import React from 'react';
import { 
  View, 
  StyleSheet, 
  Text, 
  ScrollView, 
  Dimensions 
} from 'react-native';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { useAuth } from '@/hooks/useAuth';
import { COLORS, SPACING, SIZES } from '@/utils/constants';

const { width } = Dimensions.get('window');

export const OnboardingScreen: React.FC = () => {
  const { setFirstLaunch } = useAuth();

  const handleGetStarted = () => {
    setFirstLaunch(false);
  };

  const features = [
    {
      icon: '📊',
      title: 'Gestão Financeira',
      description: 'Controle suas receitas e despesas de forma simples e organizada',
    },
    {
      icon: '🧾',
      title: 'NF-e Integrada',
      description: 'Emita e gerencie suas notas fiscais eletrônicas diretamente pelo app',
    },
    {
      icon: '🤖',
      title: 'Insights de IA',
      description: 'Receba recomendações inteligentes para crescer seu negócio',
    },
    {
      icon: '💰',
      title: 'Cálculo de DAS',
      description: 'Calcule e pague seus impostos MEI sem complicação',
    },
  ];

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>MEIControl</Text>
        <Text style={styles.subtitle}>Seu negócio mais forte, suas finanças em ordem</Text>
      </View>

      <View style={styles.features}>
        {features.map((feature, index) => (
          <Card key={index} style={styles.featureCard}>
            <View style={styles.featureIcon}>
              <Text style={styles.iconText}>{feature.icon}</Text>
            </View>
            <Text style={styles.featureTitle}>{feature.title}</Text>
            <Text style={styles.featureDescription}>{feature.description}</Text>
          </Card>
        ))}
      </View>

      <View style={styles.pricing}>
        <Card style={styles.pricingCard}>
          <Text style={styles.price}>R$ 29,90/mês</Text>
          <Text style={styles.priceDescription}>
            Acesso completo a todas as funcionalidades
          </Text>
          <View style={styles.benefits}>
            <Text style={styles.benefit}>✓ Transações ilimitadas</Text>
            <Text style={styles.benefit}>✓ Relatórios avançados</Text>
            <Text style={styles.benefit}>✓ Insights de IA</Text>
            <Text style={styles.benefit}>✓ Suporte prioritário</Text>
          </View>
        </Card>
      </View>

      <View style={styles.footer}>
        <Button
          title="Começar Agora"
          onPress={handleGetStarted}
          style={styles.button}
        />
        <Text style={styles.trialText}>
          7 dias grátis. Cancele quando quiser.
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl * 2,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  features: {
    marginBottom: SPACING.xl * 2,
  },
  featureCard: {
    alignItems: 'center',
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  featureIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  iconText: {
    fontSize: 24,
  },
  featureTitle: {
    fontSize: SIZES.large,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  featureDescription: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  pricing: {
    marginBottom: SPACING.xl * 2,
  },
  pricingCard: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
  },
  priceDescription: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  benefits: {
    alignSelf: 'stretch',
  },
  benefit: {
    fontSize: SIZES.medium,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  footer: {
    alignItems: 'center',
  },
  button: {
    marginBottom: SPACING.md,
    width: width - SPACING.lg * 2,
  },
  trialText: {
    fontSize: SIZES.small,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});