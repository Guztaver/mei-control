import React, { useState } from 'react';
import { 
  View, 
  StyleSheet, 
  Alert, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
  Text 
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '@/navigation';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useAuth } from '@/hooks/useAuth';
import { 
  validateEmail, 
  validatePassword, 
  validateName, 
  validatePhone,
  validateCNPJ,
  formatPhone,
  formatCNPJ
} from '@/utils/validators';
import { COLORS, SPACING } from '@/utils/constants';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    cnpj: '',
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const { register, isLoading, error, clearError } = useAuth();

  React.useEffect(() => {
    if (error) {
      Alert.alert('Erro', error);
      clearError();
    }
  }, [error, clearError]);

  const updateFormData = (field: string, value: string) => {
    let formattedValue = value;
    
    if (field === 'phone') {
      formattedValue = formatPhone(value);
    } else if (field === 'cnpj') {
      formattedValue = formatCNPJ(value);
    }
    
    setFormData(prev => ({ ...prev, [field]: formattedValue }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!validateName(formData.name)) {
      newErrors.name = 'Nome deve ter entre 3 e 100 caracteres';
    }

    if (!validateEmail(formData.email)) {
      newErrors.email = 'E-mail inválido';
    }

    const passwordValidation = validatePassword(formData.password);
    if (!passwordValidation.isValid) {
      newErrors.password = passwordValidation.message || 'Senha inválida';
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'As senhas não coincidem';
    }

    if (formData.phone) {
      const cleanedPhone = formData.phone.replace(/\D/g, '');
      if (cleanedPhone.length > 0 && cleanedPhone.length < 10) {
        newErrors.phone = 'Telefone deve ter 10 ou 11 dígitos';
      }
    }

    if (formData.cnpj) {
      const cleanedCNPJ = formData.cnpj.replace(/\D/g, '');
      if (cleanedCNPJ.length > 0 && cleanedCNPJ.length < 14) {
        newErrors.cnpj = 'CNPJ deve ter 14 dígitos';
      } else if (cleanedCNPJ.length === 14 && !validateCNPJ(formData.cnpj)) {
        newErrors.cnpj = 'CNPJ inválido';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        cnpj: formData.cnpj,
      });
    } catch (error) {
      // Error is handled in the hook
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Criar Conta</Text>
          <Text style={styles.subtitle}>Junte-se ao MEIControl</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Nome completo"
            value={formData.name}
            onChangeText={(value) => updateFormData('name', value)}
            placeholder="Seu nome completo"
            error={errors.name}
          />

          <Input
            label="E-mail"
            value={formData.email}
            onChangeText={(value) => updateFormData('email', value)}
            placeholder="seu@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />

          <Input
            label="Senha"
            value={formData.password}
            onChangeText={(value) => updateFormData('password', value)}
            placeholder="Digite sua senha"
            secureTextEntry
            textContentType="newPassword"
            autoComplete="password"
            autoCorrect={false}
            autoCapitalize="none"
            error={errors.password}
          />

          <Input
            label="Confirmar senha"
            value={formData.confirmPassword}
            onChangeText={(value) => updateFormData('confirmPassword', value)}
            placeholder="Confirme sua senha"
            secureTextEntry
            textContentType="newPassword"
            autoComplete="password"
            autoCorrect={false}
            autoCapitalize="none"
            error={errors.confirmPassword}
          />

          <Input
            label="Telefone (opcional)"
            value={formData.phone}
            onChangeText={(value) => {
              const cleaned = value.replace(/\D/g, '');
              const formatted = formatPhone(cleaned);
              setFormData(prev => ({ ...prev, phone: formatted }));
              if (errors.phone) {
                setErrors(prev => ({ ...prev, phone: '' }));
              }
            }}
            placeholder="(00) 00000-0000"
            keyboardType="phone-pad"
            error={errors.phone}
          />

          <Input
            label="CNPJ (opcional) - Teste: 04.252.011/0001-10"
            value={formData.cnpj}
            onChangeText={(value) => {
              const cleaned = value.replace(/\D/g, '');
              const formatted = formatCNPJ(cleaned);
              setFormData(prev => ({ ...prev, cnpj: formatted }));
              if (errors.cnpj) {
                setErrors(prev => ({ ...prev, cnpj: '' }));
              }
            }}
            placeholder="00.000.000/0000-00"
            keyboardType="numeric"
            error={errors.cnpj}
          />

          <Button
            title="Criar conta"
            onPress={handleRegister}
            loading={isLoading}
            style={styles.registerButton}
          />
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Já tem uma conta?</Text>
          <Button
            title="Fazer login"
            onPress={() => navigation.navigate('Login')}
            variant="outline"
            size="small"
          />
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
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl * 2,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
  },
  form: {
    marginBottom: SPACING.xl * 2,
  },
  registerButton: {
    marginBottom: SPACING.md,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
});