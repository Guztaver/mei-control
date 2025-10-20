import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { TransactionStackParamList } from '@/navigation/types';

import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { Card } from '@/components/common/Card';

import { useCreateTransactionMutation } from '@/store/api/transactionApi';
import { TRANSACTION_CATEGORIES, PAYMENT_METHODS } from '@/utils/constants';
import { validateAmount, validateRequired } from '@/utils/validators';
import { formatDate } from '@/utils/formatters';

type Props = NativeStackScreenProps<TransactionStackParamList, 'AddTransaction'>;

export const AddTransactionScreen: React.FC<Props> = ({ route, navigation }) => {
  const initialType = route.params?.type || 'income';
  
  const [formData, setFormData] = useState({
    type: initialType,
    amount: '',
    category: '',
    description: '',
    date: formatDate(new Date(), 'api'),
    paymentMethod: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showPaymentMethodPicker, setShowPaymentMethodPicker] = useState(false);

  const [createTransaction, { isLoading }] = useCreateTransactionMutation();

  const categories = formData.type === 'income' 
    ? TRANSACTION_CATEGORIES.income 
    : TRANSACTION_CATEGORIES.expense;

  useEffect(() => {
    // Reset category when type changes
    setFormData(prev => ({
      ...prev,
      type: initialType,
      category: '',
    }));
  }, [initialType]);

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!validateAmount(formData.amount)) {
      newErrors.amount = 'Valor inválido';
    }

    if (!validateRequired(formData.category)) {
      newErrors.category = 'Categoria é obrigatória';
    }

    if (!validateRequired(formData.date)) {
      newErrors.date = 'Data é obrigatória';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      await createTransaction({
        ...formData,
        amount: parseFloat(formData.amount.replace(',', '.')),
      }).unwrap();

      Alert.alert(
        'Sucesso',
        'Transação adicionada com sucesso!',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      Alert.alert(
        'Erro',
        error.data?.error || 'Não foi possível adicionar a transação'
      );
    }
  };

  const CategoryPicker = () => (
    <Card style={styles.pickerCard}>
      <Text style={styles.pickerTitle}>Categoria</Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryContainer}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryChip,
              formData.category === category && styles.categoryChipSelected,
            ]}
            onPress={() => {
              updateFormData('category', category);
              setShowCategoryPicker(false);
            }}
          >
            <Text style={[
              styles.categoryText,
              formData.category === category && styles.categoryTextSelected,
            ]}>
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Card>
  );

  const PaymentMethodPicker = () => (
    <Card style={styles.pickerCard}>
      <Text style={styles.pickerTitle}>Forma de Pagamento</Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryContainer}
      >
        {PAYMENT_METHODS.map((method) => (
          <TouchableOpacity
            key={method}
            style={[
              styles.categoryChip,
              formData.paymentMethod === method && styles.categoryChipSelected,
            ]}
            onPress={() => {
              updateFormData('paymentMethod', method);
              setShowPaymentMethodPicker(false);
            }}
          >
            <Text style={[
              styles.categoryText,
              formData.paymentMethod === method && styles.categoryTextSelected,
            ]}>
              {method}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </Card>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.content}>
        <Text style={styles.title}>
          {formData.type === 'income' ? 'Nova Receita' : 'Nova Despesa'}
        </Text>

        {/* Type Toggle */}
        <Card style={styles.typeToggle}>
          <View style={styles.typeContainer}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                formData.type === 'income' && styles.typeButtonActive,
                { backgroundColor: formData.type === 'income' ? '#4CAF50' : 'transparent' },
              ]}
              onPress={() => updateFormData('type', 'income')}
            >
              <Text style={[
                styles.typeText,
                formData.type === 'income' && styles.typeTextActive,
              ]}>
                Receita
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeButton,
                formData.type === 'expense' && styles.typeButtonActive,
                { backgroundColor: formData.type === 'expense' ? '#F44336' : 'transparent' },
              ]}
              onPress={() => updateFormData('type', 'expense')}
            >
              <Text style={[
                styles.typeText,
                formData.type === 'expense' && styles.typeTextActive,
              ]}>
                Despesa
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        <Input
          label="Valor"
          value={formData.amount}
          onChangeText={(value) => updateFormData('amount', value)}
          placeholder="0,00"
          keyboardType="numeric"
          error={errors.amount}
        />

        <TouchableOpacity onPress={() => setShowCategoryPicker(!showCategoryPicker)}>
          <Input
            label="Categoria"
            value={formData.category}
            onChangeText={() => {}}
            placeholder="Selecione uma categoria"
            editable={false}
            error={errors.category}
          />
        </TouchableOpacity>

        {showCategoryPicker && <CategoryPicker />}

        <Input
          label="Descrição"
          value={formData.description}
          onChangeText={(value) => updateFormData('description', value)}
          placeholder="Descrição (opcional)"
          multiline
          numberOfLines={3}
        />

        <Input
          label="Data"
          value={formatDate(formData.date, 'display')}
          onChangeText={() => {}}
          placeholder="Selecione a data"
          editable={false}
          error={errors.date}
        />

        <TouchableOpacity onPress={() => setShowPaymentMethodPicker(!showPaymentMethodPicker)}>
          <Input
            label="Forma de Pagamento"
            value={formData.paymentMethod}
            onChangeText={() => {}}
            placeholder="Selecione a forma de pagamento"
            editable={false}
          />
        </TouchableOpacity>

        {showPaymentMethodPicker && <PaymentMethodPicker />}

        <Button
          title="Adicionar Transação"
          onPress={handleSubmit}
          loading={isLoading}
          style={styles.submitButton}
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
    textAlign: 'center',
  },
  typeToggle: {
    marginBottom: 24,
    padding: 4,
  },
  typeContainer: {
    flexDirection: 'row',
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    padding: 4,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#4CAF50',
  },
  typeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  typeTextActive: {
    color: '#FFF',
  },
  pickerCard: {
    marginBottom: 16,
    padding: 16,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  categoryContainer: {
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F0F0F0',
    marginRight: 8,
  },
  categoryChipSelected: {
    backgroundColor: '#4CAF50',
  },
  categoryText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  categoryTextSelected: {
    color: '#FFF',
  },
  submitButton: {
    marginTop: 24,
    marginBottom: 32,
  },
});