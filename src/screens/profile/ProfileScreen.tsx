import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { MaterialIcons } from '@expo/vector-icons';
import { RootState, AppDispatch } from '@/store';
import { logout } from '@/store/slices/authSlice';
import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';

export const ProfileScreen: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation();
  const { user } = useSelector((state: RootState) => state.auth);

  const handleLogout = () => {
    Alert.alert(
      'Sair',
      'Tem certeza que deseja sair da sua conta?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: () => {
            dispatch(logout());
          },
        },
      ]
    );
  };

  const handleEditProfile = () => {
    Alert.alert('Editar Perfil', 'Funcionalidade em desenvolvimento');
  };

  const handleSecurity = () => {
    Alert.alert('Segurança', 'Funcionalidade em desenvolvimento');
  };

  const handleHelp = () => {
    Alert.alert('Ajuda', 'Funcionalidade em desenvolvimento');
  };

  const handleAbout = () => {
    Alert.alert(
      'Sobre',
      'MEIControl v1.0.0\n\nSistema completo de gestão financeira para Microempreendedores Individuais.'
    );
  };

  const ProfileItem = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    showArrow = true 
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    onPress: () => void;
    showArrow?: boolean;
  }) => (
    <TouchableOpacity style={styles.profileItem} onPress={onPress}>
      <View style={styles.profileItemLeft}>
        <MaterialIcons name={icon} size={24} color={COLORS.primary} />
        <View style={styles.profileItemContent}>
          <Text style={styles.profileItemTitle}>{title}</Text>
          {subtitle && <Text style={styles.profileItemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {showArrow && (
        <MaterialIcons name="chevron-right" size={24} color={COLORS.textSecondary} />
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <Card style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <Image
              source={{ uri: 'https://via.placeholder.com/80x80/2E7D32/FFFFFF?text=MEI' }}
              style={styles.avatar}
            />
            <TouchableOpacity style={styles.editAvatarButton} onPress={handleEditProfile}>
              <MaterialIcons name="camera-alt" size={20} color={COLORS.white} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{user?.name || 'Usuário'}</Text>
            <Text style={styles.profileEmail}>{user?.email || 'email@example.com'}</Text>
            {user?.cnpj && (
              <Text style={styles.profileCnpj}>CNPJ: {user.cnpj}</Text>
            )}
            <View style={styles.statusBadge}>
              <MaterialIcons name="check-circle" size={16} color={COLORS.success} />
              <Text style={styles.statusText}>Conta Verificada</Text>
            </View>
          </View>
        </View>
      </Card>

      {/* Account Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Conta</Text>
        
        <ProfileItem
          icon="person"
          title="Editar Perfil"
          subtitle="Nome, email, telefone"
          onPress={handleEditProfile}
        />
        
        <ProfileItem
          icon="security"
          title="Segurança"
          subtitle="Senha, autenticação de dois fatores"
          onPress={handleSecurity}
        />
        
        <ProfileItem
          icon="business"
          title="Dados do Negócio"
          subtitle="Informações da sua empresa"
          onPress={() => navigation.navigate('Settings' as never)}
        />
      </Card>

      {/* App Settings */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Aplicativo</Text>
        
        <ProfileItem
          icon="notifications"
          title="Notificações"
          subtitle="Gerenciar notificações"
          onPress={() => navigation.navigate('Settings' as never)}
        />
        
        <ProfileItem
          icon="palette"
          title="Aparência"
          subtitle="Tema, idioma, moeda"
          onPress={() => navigation.navigate('Settings' as never)}
        />
        
        <ProfileItem
          icon="privacy-tip"
          title="Privacidade"
          subtitle="Configurações de privacidade"
          onPress={() => navigation.navigate('Settings' as never)}
        />
      </Card>

      {/* Support */}
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Suporte</Text>
        
        <ProfileItem
          icon="help"
          title="Ajuda"
          subtitle="Perguntas frequentes e tutoriais"
          onPress={handleHelp}
        />
        
        <ProfileItem
          icon="contact-support"
          title="Contato"
          subtitle="Fale conosco"
          onPress={() => Alert.alert('Contato', 'Email: suporte@meicontrol.com.br')}
        />
        
        <ProfileItem
          icon="info"
          title="Sobre"
          subtitle="Versão e informações do app"
          onPress={handleAbout}
        />
      </Card>

      {/* Logout Button */}
      <Card style={styles.card}>
        <Button
          title="Sair da Conta"
          onPress={handleLogout}
          style={styles.logoutButton}
          variant="outline"
          icon={<MaterialIcons name="logout" size={20} color={COLORS.error} />}
        />
      </Card>

      {/* App Version */}
      <View style={styles.versionContainer}>
        <Text style={styles.versionText}>MEIControl v1.0.0</Text>
        <Text style={styles.versionSubtext}>© 2025 MEIControl</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  profileCard: {
    margin: SPACING.lg,
    marginBottom: SPACING.md,
  },
  profileHeader: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: SPACING.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.background,
  },
  profileInfo: {
    alignItems: 'center',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  profileEmail: {
    fontSize: 16,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  profileCnpj: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: COLORS.success,
    fontWeight: '500',
    marginLeft: SPACING.xs,
  },
  card: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileItemContent: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  profileItemTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  profileItemSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  logoutButton: {
    borderColor: COLORS.error,
  },
  versionContainer: {
    alignItems: 'center',
    padding: SPACING.lg,
    marginTop: SPACING.md,
  },
  versionText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  versionSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
});