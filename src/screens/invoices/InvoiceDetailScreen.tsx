import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { InvoiceStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useGetInvoiceByIdQuery } from '@/store/api/invoiceApi';
import { 
  useGenerateNFEMutation, 
  useCancelNFEMutation, 
  useGetNFEStatusQuery,
  useGeneratePDFMutation,
  useSendByEmailMutation 
} from '@/store/api/nfeApi';
import { Invoice } from '@/types/invoice';
import { NFE } from '@/types/nfe';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<InvoiceStackParamList, 'InvoiceDetail'>;

export const InvoiceDetailScreen: React.FC<Props> = ({ route, navigation }) => {
  const { invoiceId } = route.params;
  const [showActions, setShowActions] = useState(false);

  const {
    data: invoice,
    isLoading,
    error,
    refetch,
  } = useGetInvoiceByIdQuery(invoiceId);

  const [generateNFE] = useGenerateNFEMutation();
  const [cancelNFE] = useCancelNFEMutation();
  const [generatePDF] = useGeneratePDFMutation();
  const [sendByEmail] = useSendByEmailMutation();

  const { data: nfeStatus } = useGetNFEStatusQuery(invoiceId, {
    skip: !invoice?.xmlUrl,
  });

  useEffect(() => {
    if (error) {
      Alert.alert('Erro', 'Não foi possível carregar os detalhes da nota fiscal');
    }
  }, [error]);

  const handleGenerateNFE = async () => {
    if (!invoice?.clientName || !invoice?.clientCnpj) {
      Alert.alert(
        'Dados Incompletos',
        'É necessário preencher o nome e CNPJ do cliente para gerar a NF-e.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      const result = await generateNFE(invoice.id).unwrap();

      Alert.alert(
        'NF-e Gerada',
        `NF-e ${result.number} gerada com sucesso!\n\nChave de acesso: ${result.accessKey}`,
        [
          {
            text: 'Compartilhar',
            onPress: () => handleShareNFE(result),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ]
      );
      
      // Refetch to get updated data
      refetch();
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.data?.error || 'Não foi possível gerar a NF-e'
      );
    }
  };

  const handleCancelNFE = () => {
    Alert.prompt(
      'Cancelar NF-e',
      'Digite a justificativa para o cancelamento:',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Confirmar',
          onPress: async (justification?: string) => {
            if (!justification || justification.trim().length < 15) {
              Alert.alert('Erro', 'Justificativa deve ter pelo menos 15 caracteres');
              return;
            }

            try {
              await cancelNFE({
                id: invoice?.id || '',
                justification: justification.trim(),
              }).unwrap();

              Alert.alert('Sucesso', 'NF-e cancelada com sucesso');
              refetch();
            } catch (error: any) {
              Alert.alert(
                'Erro',
                error.data?.error || 'Não foi possível cancelar a NF-e'
              );
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const handleShareNFE = (nfeResult: NFE) => {
    const message = `NF-e ${nfeResult.number}\n` +
      `Valor: ${formatCurrency(Number(invoice?.amount || 0))}\n` +
      `Cliente: ${invoice?.clientName}\n` +
      `Chave: ${nfeResult.accessKey}`;

    Share.share({
      message,
      title: `NF-e ${nfeResult.number}`,
    });
  };

  const handleGeneratePDF = async () => {
    try {
      const result = await generatePDF(invoiceId).unwrap();
      Alert.alert(
        'PDF Gerado',
        'PDF da NF-e gerado com sucesso!',
        [
          {
            text: 'Compartilhar PDF',
            onPress: () => Share.share({ url: result.pdfUrl }),
          },
          {
            text: 'OK',
            style: 'cancel',
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.data?.error || 'Não foi possível gerar o PDF'
      );
    }
  };

  const handleSendEmail = () => {
    Alert.prompt(
      'Enviar NF-e por E-mail',
      'Digite o e-mail do destinatário:',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Enviar',
          onPress: async (email?: string) => {
            if (!email || !email.includes('@')) {
              Alert.alert('Erro', 'E-mail inválido');
              return;
            }

            try {
              await sendByEmail({
                id: invoiceId,
                recipientEmail: email.trim(),
              }).unwrap();

              Alert.alert('Sucesso', 'NF-e enviada por e-mail com sucesso!');
            } catch (error: any) {
              Alert.alert(
                'Erro',
                error.data?.error || 'Não foi possível enviar o e-mail'
              );
            }
          },
        },
      ],
      'plain-text'
    );
  };

  const handleShareInvoice = () => {
    if (!invoice) return;

    const message = `Nota Fiscal #${invoice.number}\n` +
      `Valor: ${formatCurrency(Number(invoice.amount))}\n` +
      `Cliente: ${invoice.clientName || 'Não informado'}\n` +
      `Emissão: ${formatDate(invoice.issueDate, 'display')}`;

    Share.share({
      message,
      title: `NF #${invoice.number}`,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return COLORS.success;
      case 'pending': return COLORS.warning;
      case 'overdue': return COLORS.error;
      case 'cancelled': return COLORS.textSecondary;
      default: return COLORS.textSecondary;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'paid': return 'Paga';
      case 'pending': return 'Pendente';
      case 'overdue': return 'Vencida';
      case 'cancelled': return 'Cancelada';
      default: return status;
    }
  };

  const canGenerateNFE = invoice?.status === 'pending' && 
    invoice?.clientName && 
    invoice?.clientCnpj;

  const canCancelNFE = invoice?.status === 'paid';

  if (isLoading) {
    return <LoadingSpinner fullScreen text="Carregando detalhes..." />;
  }

  if (!invoice) {
    return (
      <View style={styles.errorContainer}>
        <MaterialIcons name="error" size={64} color={COLORS.error} />
        <Text style={styles.errorText}>Nota fiscal não encontrada</Text>
        <Button
          title="Voltar"
          onPress={() => navigation.goBack()}
          style={styles.errorButton}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>NF #{invoice.number}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(invoice.status) }]}>
          <Text style={styles.statusText}>{getStatusText(invoice.status)}</Text>
        </View>
      </View>

      {/* Main Information */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Informações da Nota</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Valor:</Text>
          <Text style={styles.infoValue}>{formatCurrency(Number(invoice.amount))}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Data de Emissão:</Text>
          <Text style={styles.infoValue}>{formatDate(invoice.issueDate, 'display')}</Text>
        </View>

        {invoice.dueDate && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Data de Vencimento:</Text>
            <Text style={styles.infoValue}>{formatDate(invoice.dueDate, 'display')}</Text>
          </View>
        )}

        {invoice.xmlUrl && (
          <>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>NF-e Gerada:</Text>
              <Text style={[styles.infoValue, { color: COLORS.success }]}>Sim</Text>
            </View>
            
            {nfeStatus && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Status NF-e:</Text>
                <Text style={[
                  styles.infoValue, 
                  { color: nfeStatus.authorized ? COLORS.success : COLORS.warning }
                ]}>
                  {nfeStatus.authorized ? 'Autorizada' : 'Pendente'}
                </Text>
              </View>
            )}
          </>
        )}
      </Card>

      {/* Client Information */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Dados do Cliente</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nome:</Text>
          <Text style={styles.infoValue}>{invoice.clientName || 'Não informado'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>CNPJ:</Text>
          <Text style={styles.infoValue}>{invoice.clientCnpj || 'Não informado'}</Text>
        </View>
      </Card>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        {canGenerateNFE && (
          <Button
            title="Gerar NF-e"
            onPress={handleGenerateNFE}
            icon={<MaterialIcons name="description" size={20} color={COLORS.background} />}
            style={styles.actionButton}
          />
        )}

        {canCancelNFE && (
          <Button
            title="Cancelar NF-e"
            onPress={handleCancelNFE}
            icon={<MaterialIcons name="cancel" size={20} color={COLORS.background} />}
            variant="outline"
            style={styles.actionButton}
          />
         )}

         {invoice.xmlUrl && (
           <>
             <Button
               title="Gerar PDF"
               onPress={handleGeneratePDF}
               icon={<MaterialIcons name="picture-as-pdf" size={20} color={COLORS.background} />}
               variant="outline"
               style={styles.actionButton}
             />

             <Button
               title="Enviar por E-mail"
               onPress={handleSendEmail}
               icon={<MaterialIcons name="email" size={20} color={COLORS.background} />}
               variant="outline"
               style={styles.actionButton}
             />
           </>
         )}

         <Button
           title="Compartilhar"
           onPress={handleShareInvoice}
           icon={<MaterialIcons name="share" size={20} color={COLORS.background} />}
           variant="outline"
           style={styles.actionButton}
         />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: getSpacing(1),
    paddingBottom: getSpacing(0.5),
  },
  title: {
    fontSize: isTablet() ? 24 : 20,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  statusBadge: {
    paddingHorizontal: getSpacing(0.75),
    paddingVertical: getSpacing(0.25),
    borderRadius: 12,
  },
  statusText: {
    fontSize: isTablet() ? 14 : 12,
    fontWeight: '600',
    color: COLORS.background,
  },
  card: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  cardTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(1),
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: getSpacing(0.5),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  infoValue: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '500',
    color: COLORS.text,
    flex: 2,
    textAlign: 'right',
  },
  actionsContainer: {
    paddingHorizontal: getSpacing(1),
    paddingBottom: getSpacing(2),
    gap: getSpacing(0.75),
  },
  actionButton: {
    width: '100%',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: getSpacing(2),
  },
  errorText: {
    fontSize: isTablet() ? 18 : 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: getSpacing(1),
    marginBottom: getSpacing(2),
  },
  errorButton: {
    paddingHorizontal: getSpacing(3),
  },
});