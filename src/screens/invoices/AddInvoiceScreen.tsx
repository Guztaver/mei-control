import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { InvoiceStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Card } from '@/components/common/Card';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useCreateInvoiceMutation } from '@/store/api/invoiceApi';
import { useGenerateNFEMutation, useValidateRecipientMutation } from '@/store/api/nfeApi';
import { Invoice } from '@/types/invoice';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency, formatDate } from '@/utils/formatters';
import { validateRequired, validateCNPJ, validateAmount } from '@/utils/validators';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<InvoiceStackParamList, 'AddInvoice'>;

export const AddInvoiceScreen: React.FC<Props> = ({ navigation }) => {
  const [formData, setFormData] = useState({
    number: '',
    amount: '',
    clientName: '',
    clientCnpj: '',
    description: '',
    issueDate: formatDate(new Date(), 'api'),
    dueDate: formatDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 'api'), // 30 days from now
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showNFEGeneration, setShowNFEGeneration] = useState(false);
  const [generatedNFE, setGeneratedNFE] = useState<any>(null);
  const [recipientValidation, setRecipientValidation] = useState<any>(null);

  const [createInvoice, { isLoading: isCreatingInvoice }] = useCreateInvoiceMutation();
  const [generateNFE, { isLoading: isGeneratingNFE }] = useGenerateNFEMutation();
  const [validateRecipient, { isLoading: isValidatingRecipient }] = useValidateRecipientMutation();

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }

    // Clear recipient validation when CNPJ changes
    if (field === 'clientCnpj') {
      setRecipientValidation(null);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!validateRequired(formData.number)) {
      newErrors.number = 'Número da nota fiscal é obrigatório';
    }

    if (!validateAmount(formData.amount)) {
      newErrors.amount = 'Valor inválido';
    }

    if (!validateRequired(formData.clientName)) {
      newErrors.clientName = 'Nome do cliente é obrigatório';
    }

    if (!validateRequired(formData.clientCnpj)) {
      newErrors.clientCnpj = 'CNPJ do cliente é obrigatório';
    } else if (!validateCNPJ(formData.clientCnpj)) {
      newErrors.clientCnpj = 'CNPJ inválido. Use o formato XX.XXX.XXX/XXXX-XX';
    } else if (recipientValidation && !recipientValidation.isValid) {
      newErrors.clientCnpj = 'CNPJ inválido';
    }

    if (!validateRequired(formData.issueDate)) {
      newErrors.issueDate = 'Data de emissão é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleValidateRecipient = async () => {
    if (!validateRequired(formData.clientName) || !validateCNPJ(formData.clientCnpj)) {
      Alert.alert('Erro', 'Preencha nome e CNPJ do cliente corretamente');
      return;
    }

    try {
      const result = await validateRecipient({
        cnpj: formData.clientCnpj,
        name: formData.clientName,
      }).unwrap();
      
      setRecipientValidation(result);
      
      if (result.isValid) {
        Alert.alert('Sucesso', 'Cliente validado com sucesso!');
      } else {
        Alert.alert('Erro', 'Falha na validação do cliente');
      }
    } catch (error: any) {
      Alert.alert('Erro', error.data?.error || 'Falha na validação do cliente');
    }
  };

  const handleCreateInvoice = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      const invoiceData = {
        number: formData.number,
        amount: parseFloat(formData.amount.replace(',', '.')),
        clientName: formData.clientName,
        clientCnpj: formData.clientCnpj,
        description: formData.description || undefined,
        issueDate: formData.issueDate,
        dueDate: formData.dueDate || undefined,
        status: 'pending' as const,
        userId: 'current-user', // This would come from auth state
      };

      const result = await createInvoice(invoiceData).unwrap();

      Alert.alert(
        'Sucesso',
        'Nota fiscal criada com sucesso! Deseja gerar a NF-e agora?',
        [
          {
            text: 'Não',
            style: 'cancel',
            onPress: () => navigation.goBack(),
          },
          {
            text: 'Sim',
            onPress: () => {
              setShowNFEGeneration(true);
              handleGenerateNFE(result.id);
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.data?.error || 'Não foi possível criar a nota fiscal'
      );
    }
  };

  const handleGenerateNFE = async (invoiceId: string) => {
    try {
      const result = await generateNFE(invoiceId).unwrap();
      setGeneratedNFE(result);

      Alert.alert(
        'NF-e Gerada',
        `NF-e gerada com sucesso!\n\nChave de acesso: ${result.accessKey}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.data?.error || 'Não foi possível gerar a NF-e'
      );
    }
  };

  const formatAmount = (value: string) => {
    const cleanValue = value.replace(/[^\d]/g, '');
    const formattedValue = (Number(cleanValue) / 100).toFixed(2);
    return formattedValue.replace('.', ',');
  };

  const handleAmountChange = (value: string) => {
    const formattedValue = formatAmount(value);
    updateFormData('amount', formattedValue);
  };

  const formatCNPJ = (value: string) => {
    const cleanValue = value.replace(/[^\d]/g, '');
    const formattedValue = cleanValue
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
    return formattedValue;
  };

  const handleCNPJChange = (value: string) => {
    const formattedValue = formatCNPJ(value);
    updateFormData('clientCnpj', formattedValue);
  };

  const getNextInvoiceNumber = () => {
    // In a real app, this would fetch from the backend
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${year}${month}${random}`;
  };

  useEffect(() => {
    // Auto-generate invoice number
    setFormData(prev => ({
      ...prev,
      number: getNextInvoiceNumber(),
    }));
  }, []);

  if (isCreatingInvoice || isGeneratingNFE) {
    return (
      <LoadingSpinner 
        fullScreen 
        text={isGeneratingNFE ? 'Gerando NF-e...' : 'Criando nota fiscal...'} 
      />
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Nova Nota Fiscal</Text>
          <Text style={styles.subtitle}>Preencha os dados para emitir uma NF-e</Text>
        </View>

        {/* Invoice Information */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Dados da Nota Fiscal</Text>
          
          <Input
            label="Número"
            value={formData.number}
            onChangeText={(value) => updateFormData('number', value)}
            placeholder="000001"
            error={errors.number}
          />

          <Input
            label="Valor (R$)"
            value={formData.amount}
            onChangeText={handleAmountChange}
            placeholder="0,00"
            keyboardType="numeric"
            error={errors.amount}
          />

          <Input
            label="Data de Emissão"
            value={formatDate(formData.issueDate, 'display')}
            onChangeText={() => {}}
            placeholder="Selecione a data"
            disabled={true}
            error={errors.issueDate}
          />

          <Input
            label="Data de Vencimento"
            value={formatDate(formData.dueDate, 'display')}
            onChangeText={() => {}}
            placeholder="Selecione a data"
            disabled={true}
          />
        </Card>

        {/* Client Information */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Dados do Cliente</Text>
          
          <Input
            label="Nome/Razão Social"
            value={formData.clientName}
            onChangeText={(value) => updateFormData('clientName', value)}
            placeholder="Nome do cliente"
            error={errors.clientName}
          />

          <View style={styles.cnpjContainer}>
            <Input
              label="CNPJ"
              value={formData.clientCnpj}
              onChangeText={handleCNPJChange}
              placeholder="XX.XXX.XXX/XXXX-XX"
              keyboardType="numeric"
              error={errors.clientCnpj}
              style={styles.cnpjInput}
            />
            <TouchableOpacity
              style={[
                styles.validateButton,
                isValidatingRecipient && styles.validateButtonDisabled,
                recipientValidation?.isValid && styles.validateButtonSuccess
              ]}
              onPress={handleValidateRecipient}
              disabled={isValidatingRecipient}
            >
              <MaterialIcons 
                name={recipientValidation?.isValid ? "check-circle" : "search"} 
                size={16} 
                color={COLORS.background} 
              />
              <Text style={styles.validateButtonText}>
                {isValidatingRecipient ? 'Validando...' : 'Validar'}
              </Text>
            </TouchableOpacity>
          </View>
          
          {recipientValidation && (
            <View style={[
              styles.validationResult,
              recipientValidation.isValid ? styles.validationSuccess : styles.validationError
            ]}>
              <MaterialIcons 
                name={recipientValidation.isValid ? "check-circle" : "error"} 
                size={16} 
                color={recipientValidation.isValid ? COLORS.success : COLORS.error} 
              />
              <Text style={[
                styles.validationText,
                recipientValidation.isValid ? styles.validationTextSuccess : styles.validationTextError
              ]}>
                {recipientValidation.isValid ? 'Cliente validado com sucesso' : 'Falha na validação do cliente'}
              </Text>
            </View>
          )}
        </Card>

        {/* Service/Product Information */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Descrição do Serviço</Text>
          
          <Input
            label="Descrição"
            value={formData.description}
            onChangeText={(value) => updateFormData('description', value)}
            placeholder="Descreva o serviço ou produto"
            multiline
            numberOfLines={4}
            style={styles.descriptionInput}
          />
        </Card>

        {/* NF-e Information */}
        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <MaterialIcons name="info" size={24} color={COLORS.primary} />
            <Text style={styles.infoTitle}>Sobre a NF-e</Text>
          </View>
          <Text style={styles.infoText}>
            A Nota Fiscal Eletrônica (NF-e) é um documento digital que 
            comprova a operação de venda de produtos ou prestação de serviços. 
            Ao criar esta nota fiscal, você poderá gerar a NF-e automaticamente.
          </Text>
          <View style={styles.benefitsList}>
            <View style={styles.benefitItem}>
              <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
              <Text style={styles.benefitText}>Validade jurídica</Text>
            </View>
            <View style={styles.benefitItem}>
              <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
              <Text style={styles.benefitText}>Comprovação de renda</Text>
            </View>
            <View style={styles.benefitItem}>
              <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
              <Text style={styles.benefitText}>Obrigações fiscais</Text>
            </View>
          </View>
        </Card>

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            title="Criar Nota Fiscal"
            onPress={handleCreateInvoice}
            icon={<MaterialIcons name="description" size={20} color={COLORS.background} />}
            style={styles.createButton}
          />
          
          <TouchableOpacity 
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: getSpacing(1),
    paddingBottom: getSpacing(2),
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
    textAlign: 'center',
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
  descriptionInput: {
    height: 100,
  },
  infoCard: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
    backgroundColor: '#F0F8FF',
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: getSpacing(0.75),
  },
  infoTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: getSpacing(0.5),
  },
  infoText: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: getSpacing(1),
  },
  benefitsList: {
    gap: getSpacing(0.5),
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: getSpacing(0.5),
  },
  benefitText: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.text,
  },
  buttonContainer: {
    paddingHorizontal: getSpacing(1),
    marginTop: getSpacing(1),
    gap: getSpacing(0.75),
  },
  createButton: {
    width: '100%',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: getSpacing(1),
  },
  cancelButtonText: {
    fontSize: isTablet() ? 16 : 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  cnpjContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: getSpacing(0.5),
  },
  cnpjInput: {
    flex: 1,
  },
  validateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: getSpacing(0.75),
    paddingVertical: getSpacing(0.75),
    borderRadius: 8,
    gap: getSpacing(0.25),
  },
  validateButtonDisabled: {
    backgroundColor: COLORS.textSecondary,
  },
  validateButtonSuccess: {
    backgroundColor: COLORS.success,
  },
  validateButtonText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.background,
    fontWeight: '500',
  },
  validationResult: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: getSpacing(0.5),
    paddingHorizontal: getSpacing(0.75),
    paddingVertical: getSpacing(0.5),
    borderRadius: 6,
    gap: getSpacing(0.5),
  },
  validationSuccess: {
    backgroundColor: '#E8F5E8',
    borderWidth: 1,
    borderColor: COLORS.success,
  },
  validationError: {
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  validationText: {
    fontSize: isTablet() ? 12 : 10,
    fontWeight: '500',
  },
  validationTextSuccess: {
    color: COLORS.success,
  },
  validationTextError: {
    color: COLORS.error,
  },
});