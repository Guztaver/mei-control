import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Share,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PixStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useCreatePixQRCodeMutation, useGetPixKeysQuery } from '@/store/api/pixApi';
import { PixQRCode } from '@/types/pix';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<PixStackParamList, 'GenerateQR'>;

export const GenerateQRScreen: React.FC<Props> = ({ navigation }) => {
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    pixKeyId: '',
    merchantName: '',
    merchantCity: '',
    expiresAt: '',
  });

  const [generatedQR, setGeneratedQR] = useState<PixQRCode | null>(null);

  const [generateQR, { isLoading: isGenerating }] = useCreatePixQRCodeMutation();
  const { data: pixKeys } = useGetPixKeysQuery();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.pixKeyId) {
      Alert.alert('Erro', 'Selecione uma chave PIX');
      return false;
    }

    if (!formData.merchantName.trim()) {
      Alert.alert('Erro', 'Informe o nome do estabelecimento');
      return false;
    }

    if (!formData.merchantCity.trim()) {
      Alert.alert('Erro', 'Informe a cidade do estabelecimento');
      return false;
    }

    const amount = parseFloat(formData.amount.replace(/[^\d,]/g, '').replace(',', '.'));
    if (!amount || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    return true;
  };

  const handleGenerateQR = async () => {
    if (!validateForm()) return;

    try {
      const amount = parseFloat(formData.amount.replace(/[^\d,]/g, '').replace(',', '.'));
      
      const qrCode = await generateQR({
        amount,
        description: formData.description,
        pixKeyId: formData.pixKeyId,
        merchantName: formData.merchantName,
        merchantCity: formData.merchantCity,
        expiresHours: formData.expiresAt ? Math.ceil((new Date(formData.expiresAt).getTime() - new Date().getTime()) / (1000 * 60 * 60)) : undefined,
      }).unwrap();

      setGeneratedQR(qrCode);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível gerar o QR Code. Tente novamente.');
    }
  };

  const handleShareQR = async () => {
    if (!generatedQR) return;

    try {
      await Share.share({
        message: `Pague via PIX: ${formatCurrency(generatedQR.amount)}\n${generatedQR.description || ''}\n\nUse o QR Code ou a chave PIX: ${generatedQR.pixKey?.value || ''}`,
        title: 'Pagamento PIX',
      });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível compartilhar o QR Code.');
    }
  };

  const handleCopyQRData = () => {
    if (!generatedQR) return;

    // In a real app, you would copy the QR code data or PIX key
    Alert.alert('Sucesso', 'Dados do QR Code copiados!');
  };

  const formatAmount = (value: string) => {
    const cleanValue = value.replace(/[^\d]/g, '');
    const formattedValue = (Number(cleanValue) / 100).toFixed(2);
    return formattedValue.replace('.', ',');
  };

  const handleAmountChange = (value: string) => {
    const formattedValue = formatAmount(value);
    handleInputChange('amount', formattedValue);
  };

  const getExpirationDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  if (isGenerating) {
    return <LoadingSpinner fullScreen text="Gerando QR Code..." />;
  }

  if (generatedQR) {
    return (
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>QR Code Gerado</Text>
          <Text style={styles.subtitle}>Compartilhe para receber pagamento</Text>
        </View>

        <Card style={styles.qrCard}>
          <View style={styles.qrPlaceholder}>
            <MaterialIcons name="qr-code-2" size={120} color={COLORS.primary} />
            <Text style={styles.qrAmount}>{formatCurrency(generatedQR.amount)}</Text>
            {generatedQR.description && (
              <Text style={styles.qrDescription}>{generatedQR.description}</Text>
            )}
          </View>

          <View style={styles.qrInfo}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Chave PIX:</Text>
              <Text style={styles.infoValue}>{generatedQR.pixKey?.value || ''}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Beneficiário:</Text>
              <Text style={styles.infoValue}>{generatedQR.merchantName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Cidade:</Text>
              <Text style={styles.infoValue}>{generatedQR.merchantCity}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Expira em:</Text>
              <Text style={styles.infoValue}>
                {new Date(generatedQR.expiresAt).toLocaleDateString('pt-BR')}
              </Text>
            </View>
          </View>

          <View style={styles.qrActions}>
            <Button
              title="Compartilhar"
              onPress={handleShareQR}
              icon={<MaterialIcons name="share" size={20} color={COLORS.background} />}
              style={styles.actionButton}
            />
            <Button
              title="Copiar Dados"
              onPress={handleCopyQRData}
              icon={<MaterialIcons name="content-copy" size={20} color={COLORS.background} />}
              variant="outline"
              style={styles.actionButton}
            />
          </View>
        </Card>

        <View style={styles.buttonContainer}>
          <Button
            title="Gerar Novo"
            onPress={() => {
              setGeneratedQR(null);
              setFormData({
                amount: '',
                description: '',
                pixKeyId: '',
                merchantName: '',
                merchantCity: '',
                expiresAt: '',
              });
            }}
            style={styles.newButton}
          />
          <Button
            title="Voltar"
            onPress={() => navigation.goBack()}
            variant="outline"
            style={styles.backButton}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Gerar QR Code</Text>
        <Text style={styles.subtitle}>Crie um QR Code para receber pagamentos</Text>
      </View>

      {/* PIX Key Selection */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Chave PIX</Text>
        {pixKeys && pixKeys.length > 0 ? (
          pixKeys.map((key) => (
            <TouchableOpacity
              key={key.id}
              style={[
                styles.keyOption,
                formData.pixKeyId === key.id && styles.keyOptionSelected,
              ]}
              onPress={() => handleInputChange('pixKeyId', key.id)}
            >
              <View style={styles.keyInfo}>
                <Text style={styles.keyType}>{key.type.toUpperCase()}</Text>
                <Text style={styles.keyValue}>{key.value}</Text>
              </View>
              {formData.pixKeyId === key.id && (
                <MaterialIcons name="check-circle" size={24} color={COLORS.primary} />
              )}
              {key.isDefault && (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultText}>Padrão</Text>
                </View>
              )}
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.noKeysContainer}>
            <MaterialIcons name="vpn-key" size={48} color={COLORS.textSecondary} />
            <Text style={styles.noKeysText}>Nenhuma chave PIX cadastrada</Text>
            <Button
              title="Cadastrar Chave"
              onPress={() => navigation.navigate('PixKeys' as never)}
              style={styles.cadastrarButton}
            />
          </View>
        )}
      </Card>

      {/* Merchant Information */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Dados do Recebedor</Text>
        <Input
          label="Nome/Razão Social"
          value={formData.merchantName}
          onChangeText={(value) => handleInputChange('merchantName', value)}
          placeholder="MEI Control Serviços"
        />
        <Input
          label="Cidade"
          value={formData.merchantCity}
          onChangeText={(value) => handleInputChange('merchantCity', value)}
          placeholder="São Paulo"
        />
      </Card>

      {/* Amount and Description */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Detalhes do Pagamento</Text>
        <Input
          label="Valor (R$)"
          value={formData.amount}
          onChangeText={handleAmountChange}
          placeholder="0,00"
          keyboardType="numeric"
        />
        <Input
          label="Descrição (opcional)"
          value={formData.description}
          onChangeText={(value) => handleInputChange('description', value)}
          placeholder="Pagamento de serviço"
          multiline
          numberOfLines={3}
        />
        <Input
          label="Data de Expiração (opcional)"
          value={formData.expiresAt}
          onChangeText={(value) => handleInputChange('expiresAt', value)}
          placeholder={getExpirationDate()}
        />
      </Card>

      {/* Generate Button */}
      <View style={styles.buttonContainer}>
        <Button
          title="Gerar QR Code"
          onPress={handleGenerateQR}
          icon={<MaterialIcons name="qr-code-2" size={20} color={COLORS.background} />}
          style={styles.generateButton}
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
    padding: getSpacing(1.5),
    alignItems: 'center',
  },
  title: {
    fontSize: isTablet() ? 28 : 24,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  subtitle: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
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
  keyOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: getSpacing(1),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: getSpacing(0.75),
  },
  keyOptionSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#F0F8FF',
  },
  keyInfo: {
    flex: 1,
  },
  keyType: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  keyValue: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '500',
    color: COLORS.text,
  },
  defaultBadge: {
    backgroundColor: COLORS.success,
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 12,
  },
  defaultText: {
    fontSize: isTablet() ? 10 : 8,
    color: COLORS.background,
    fontWeight: '500',
  },
  noKeysContainer: {
    alignItems: 'center',
    paddingVertical: getSpacing(2),
  },
  noKeysText: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: getSpacing(1),
    marginBottom: getSpacing(1.5),
  },
  cadastrarButton: {
    width: '100%',
  },
  buttonContainer: {
    paddingHorizontal: getSpacing(1),
    marginBottom: getSpacing(2),
  },
  generateButton: {
    width: '100%',
  },
  qrCard: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1.5),
    alignItems: 'center',
  },
  qrPlaceholder: {
    alignItems: 'center',
    marginBottom: getSpacing(2),
  },
  qrAmount: {
    fontSize: isTablet() ? 24 : 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: getSpacing(1),
    marginBottom: getSpacing(0.5),
  },
  qrDescription: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  qrInfo: {
    width: '100%',
    marginBottom: getSpacing(2),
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
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    flex: 1,
  },
  infoValue: {
    fontSize: isTablet() ? 14 : 12,
    fontWeight: '500',
    color: COLORS.text,
    flex: 2,
    textAlign: 'right',
  },
  qrActions: {
    flexDirection: 'row',
    gap: getSpacing(1),
    width: '100%',
  },
  actionButton: {
    flex: 1,
  },
  newButton: {
    flex: 2,
  },
  backButton: {
    flex: 1,
  },
});