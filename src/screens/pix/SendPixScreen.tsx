import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PixStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useCreatePixTransactionMutation, useGetPixKeysQuery, useGetPixLimitsQuery } from '@/store/api/pixApi';
import { PixKey } from '@/types/pix';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<PixStackParamList, 'SendPix'>;

export const SendPixScreen: React.FC<Props> = ({ navigation }) => {
  const [formData, setFormData] = useState({
    pixKey: '',
    recipientName: '',
    recipientBank: '',
    amount: '',
    description: '',
  });

  const [selectedKeyType, setSelectedKeyType] = useState<'cpf' | 'cnpj' | 'email' | 'phone' | 'random'>('cpf');

  const [sendPix, { isLoading: isSending }] = useCreatePixTransactionMutation();
  const { data: pixKeys } = useGetPixKeysQuery();
  const { data: limits } = useGetPixLimitsQuery();

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    if (!formData.pixKey.trim()) {
      Alert.alert('Erro', 'Informe a chave PIX');
      return false;
    }

    if (!formData.recipientName.trim()) {
      Alert.alert('Erro', 'Informe o nome do destinatário');
      return false;
    }

    if (!formData.recipientBank.trim()) {
      Alert.alert('Erro', 'Informe o banco do destinatário');
      return false;
    }

    const amount = parseFloat(formData.amount.replace(/[^\d,]/g, '').replace(',', '.'));
    if (!amount || amount <= 0) {
      Alert.alert('Erro', 'Informe um valor válido');
      return false;
    }

    if (limits && amount > limits.remainingDaily) {
      Alert.alert('Erro', `Valor excede o limite diário disponível de ${formatCurrency(limits.remainingDaily)}`);
      return false;
    }

    return true;
  };

  const handleSendPix = async () => {
    if (!validateForm()) return;

    try {
      const amount = parseFloat(formData.amount.replace(/[^\d,]/g, '').replace(',', '.'));
      
      await sendPix({
        amount,
        description: formData.description,
        recipientName: formData.recipientName,
        recipientBank: formData.recipientBank,
        type: 'sent',
      }).unwrap();

      Alert.alert(
        'Sucesso',
        'PIX enviado com sucesso!',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível enviar o PIX. Tente novamente.');
    }
  };

  const getKeyTypeLabel = (type: string) => {
    switch (type) {
      case 'cpf': return 'CPF';
      case 'cnpj': return 'CNPJ';
      case 'email': return 'E-mail';
      case 'phone': return 'Telefone';
      case 'random': return 'Chave Aleatória';
      default: return type;
    }
  };

  const getKeyPlaceholder = (type: string) => {
    switch (type) {
      case 'cpf': return '000.000.000-00';
      case 'cnpj': return '00.000.000/0000-00';
      case 'email': return 'exemplo@email.com';
      case 'phone': return '(00) 00000-0000';
      case 'random': return '123e4567-e89b-12d3-a456-426614174000';
      default: return 'Digite a chave PIX';
    }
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

  if (isSending) {
    return <LoadingSpinner fullScreen text="Enviando PIX..." />;
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Enviar PIX</Text>
        <Text style={styles.subtitle}>Transferência instantânea</Text>
      </View>

      {/* Key Type Selection */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Tipo de Chave</Text>
        <View style={styles.keyTypeContainer}>
          {[
            { key: 'cpf', label: 'CPF', icon: 'badge' },
            { key: 'cnpj', label: 'CNPJ', icon: 'business' },
            { key: 'email', label: 'E-mail', icon: 'email' },
            { key: 'phone', label: 'Telefone', icon: 'phone' },
            { key: 'random', label: 'Aleatória', icon: 'vpn-key' },
          ].map((type) => (
            <TouchableOpacity
              key={type.key}
              style={[
                styles.keyTypeButton,
                selectedKeyType === type.key && styles.keyTypeButtonSelected,
              ]}
              onPress={() => setSelectedKeyType(type.key as any)}
            >
              <MaterialIcons 
                name={type.icon as any} 
                size={20} 
                color={selectedKeyType === type.key ? COLORS.primary : COLORS.textSecondary} 
              />
              <Text style={[
                styles.keyTypeText,
                selectedKeyType === type.key && styles.keyTypeTextSelected,
              ]}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </Card>

      {/* PIX Key Input */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Chave PIX</Text>
        <Input
          label={getKeyTypeLabel(selectedKeyType)}
          value={formData.pixKey}
          onChangeText={(value) => handleInputChange('pixKey', value)}
          placeholder={getKeyPlaceholder(selectedKeyType)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType={selectedKeyType === 'email' ? 'email-address' : 'default'}
        />
      </Card>

      {/* Recipient Information */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Dados do Destinatário</Text>
        <Input
          label="Nome Completo"
          value={formData.recipientName}
          onChangeText={(value) => handleInputChange('recipientName', value)}
          placeholder="João Silva"
        />
        <Input
          label="Banco"
          value={formData.recipientBank}
          onChangeText={(value) => handleInputChange('recipientBank', value)}
          placeholder="Banco do Brasil"
        />
      </Card>

      {/* Amount and Description */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Valores</Text>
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
      </Card>

      {/* Limits Information */}
      {limits && (
        <Card style={styles.limitsCard}>
          <View style={styles.limitsHeader}>
            <MaterialIcons name="info" size={20} color={COLORS.info} />
            <Text style={styles.limitsTitle}>Limites Disponíveis</Text>
          </View>
          <View style={styles.limitsRow}>
            <Text style={styles.limitText}>
              Diário: {formatCurrency(limits.remainingDaily)} de {formatCurrency(limits.dailyLimit)}
            </Text>
            <Text style={styles.limitText}>
              Mensal: {formatCurrency(limits.remainingMonthly)} de {formatCurrency(limits.monthlyLimit)}
            </Text>
          </View>
        </Card>
      )}

      {/* Action Buttons */}
      <View style={styles.buttonContainer}>
        <Button
          title="Cancelar"
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.cancelButton}
        />
        <Button
          title="Enviar PIX"
          onPress={handleSendPix}
          style={styles.sendButton}
        />
      </View>

      {/* Recent Contacts */}
      {pixKeys && pixKeys.length > 0 && (
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Suas Chaves</Text>
          {pixKeys.map((key: PixKey) => (
            <TouchableOpacity
              key={key.id}
              style={styles.recentContact}
              onPress={() => handleInputChange('pixKey', key.value)}
            >
              <View style={styles.contactInfo}>
                <Text style={styles.contactType}>{key.type.toUpperCase()}</Text>
                <Text style={styles.contactValue}>{key.value}</Text>
              </View>
              {key.isDefault && (
                <View style={styles.defaultBadge}>
                  <Text style={styles.defaultText}>Padrão</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </Card>
      )}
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
  keyTypeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: getSpacing(0.5),
  },
  keyTypeButton: {
    flex: 1,
    minWidth: '30%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: getSpacing(0.75),
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    gap: getSpacing(0.5),
  },
  keyTypeButtonSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  keyTypeText: {
    fontSize: isTablet() ? 12 : 10,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  keyTypeTextSelected: {
    color: COLORS.background,
  },
  limitsCard: {
    marginHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
    backgroundColor: '#F0F8FF',
    borderColor: COLORS.info,
    borderWidth: 1,
  },
  limitsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: getSpacing(0.5),
    marginBottom: getSpacing(0.75),
  },
  limitsTitle: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '600',
    color: COLORS.info,
  },
  limitsRow: {
    gap: getSpacing(0.5),
  },
  limitText: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: getSpacing(1),
    marginBottom: getSpacing(1),
    gap: getSpacing(1),
  },
  cancelButton: {
    flex: 1,
  },
  sendButton: {
    flex: 2,
  },
  recentContact: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: getSpacing(0.75),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  contactInfo: {
    flex: 1,
  },
  contactType: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  contactValue: {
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
});