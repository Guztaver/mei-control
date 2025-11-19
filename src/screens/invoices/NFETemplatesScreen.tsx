import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { InvoiceStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { Input } from '@/components/common/Input';

import { useGetNFETemplatesQuery } from '@/store/api/nfeApi';
import { NFETemplate } from '@/types/nfe';

import { COLORS, SPACING } from '@/utils/constants';
import { formatCurrency } from '@/utils/formatters';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<InvoiceStackParamList, 'NFETemplates'>;

interface TemplateItemProps {
  template: NFETemplate;
  onPress: (template: NFETemplate) => void;
  onEdit: (template: NFETemplate) => void;
  onDelete: (template: NFETemplate) => void;
  onSetDefault: (template: NFETemplate) => void;
}

const TemplateItem: React.FC<TemplateItemProps> = ({ 
  template, 
  onPress, 
  onEdit, 
  onDelete,
  onSetDefault 
}) => {
  return (
    <TouchableOpacity 
      style={styles.templateItem}
      onPress={() => onPress(template)}
      activeOpacity={0.7}
    >
      <View style={styles.templateHeader}>
        <View style={styles.templateInfo}>
          <Text style={styles.templateName}>{template.name}</Text>
          {template.description && (
            <Text style={styles.templateDescription}>{template.description}</Text>
          )}
        </View>
        {template.isDefault && (
          <View style={styles.defaultBadge}>
            <MaterialIcons name="star" size={16} color={COLORS.background} />
            <Text style={styles.defaultText}>Padrão</Text>
          </View>
        )}
      </View>

      <View style={styles.templateDetails}>
        <Text style={styles.templateProducts}>
          {template.products.length} produto(s)
        </Text>
        <Text style={styles.templateValue}>
          Total: {formatCurrency(template.products.reduce((sum, p) => sum + p.totalValue, 0))}
        </Text>
      </View>

      <View style={styles.templateActions}>
        {!template.isDefault && (
          <TouchableOpacity
            style={[styles.actionButton, styles.setDefaultButton]}
            onPress={() => onSetDefault(template)}
          >
            <MaterialIcons name="star" size={16} color={COLORS.background} />
            <Text style={styles.actionButtonText}>Definir Padrão</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.actionButton, styles.editButton]}
          onPress={() => onEdit(template)}
        >
          <MaterialIcons name="edit" size={16} color={COLORS.background} />
          <Text style={styles.actionButtonText}>Editar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => onDelete(template)}
        >
          <MaterialIcons name="delete" size={16} color={COLORS.error} />
          <Text style={[styles.actionButtonText, { color: COLORS.error }]}>Excluir</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export const NFETemplatesScreen: React.FC<Props> = ({ navigation }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<NFETemplate | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const {
    data: templates = [],
    isLoading,
    error,
    refetch,
  } = useGetNFETemplatesQuery();

  const handleTemplatePress = (template: NFETemplate) => {
    setSelectedTemplate(template);
    setDetailModalVisible(true);
  };

  const handleEditTemplate = (template: NFETemplate) => {
    // TODO: Navigate to edit template screen
    Alert.alert('Em Desenvolvimento', 'Funcionalidade de edição em desenvolvimento');
  };

  const handleDeleteTemplate = (template: NFETemplate) => {
    Alert.alert(
      'Confirmar Exclusão',
      `Tem certeza que deseja excluir o template "${template.name}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            // TODO: Implement delete mutation
            Alert.alert('Em Desenvolvimento', 'Funcionalidade de exclusão em desenvolvimento');
          },
        },
      ]
    );
  };

  const handleSetDefault = (template: NFETemplate) => {
    Alert.alert(
      'Definir como Padrão',
      `Deseja definir "${template.name}" como template padrão?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Confirmar',
          onPress: async () => {
            // TODO: Implement set default mutation
            Alert.alert('Em Desenvolvimento', 'Funcionalidade em desenvolvimento');
          },
        },
      ]
    );
  };

  const handleUseTemplate = (template: NFETemplate) => {
    setDetailModalVisible(false);
    // TODO: Navigate to AddInvoice with template data
    Alert.alert('Em Desenvolvimento', 'Funcionalidade de uso em desenvolvimento');
  };

  if (isLoading && templates.length === 0) {
    return <LoadingSpinner fullScreen text="Carregando templates..." />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Templates de NF-e</Text>
        <Button
          title="Novo Template"
          onPress={() => Alert.alert('Em Desenvolvimento', 'Funcionalidade em desenvolvimento')}
          icon={<MaterialIcons name="add" size={20} color={COLORS.background} />}
          style={styles.addButton}
        />
      </View>

      {/* Templates List */}
      <FlatList
        data={templates}
        renderItem={({ item }) => (
          <TemplateItem
            template={item}
            onPress={handleTemplatePress}
            onEdit={handleEditTemplate}
            onDelete={handleDeleteTemplate}
            onSetDefault={handleSetDefault}
          />
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialIcons name="description" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>Nenhum template encontrado</Text>
            <Text style={styles.emptySubtext}>
              Crie templates para agilizar a emissão de NF-e
            </Text>
          </View>
        }
      />

      {/* Template Detail Modal */}
      <Modal
        visible={detailModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        {selectedTemplate && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selectedTemplate.name}</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setDetailModalVisible(false)}
              >
                <MaterialIcons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalContent}>
              {selectedTemplate.description && (
                <Card style={styles.card}>
                  <Text style={styles.cardTitle}>Descrição</Text>
                  <Text style={styles.description}>{selectedTemplate.description}</Text>
                </Card>
              )}

              <Card style={styles.card}>
                <Text style={styles.cardTitle}>Produtos/Serviços</Text>
                {selectedTemplate.products.map((product, index) => (
                  <View key={product.id} style={styles.productItem}>
                    <Text style={styles.productName}>{product.description}</Text>
                    <Text style={styles.productDetails}>
                      {product.quantity} {product.unit} × {formatCurrency(product.unitValue)}
                    </Text>
                    <Text style={styles.productTotal}>
                      {formatCurrency(product.totalValue)}
                    </Text>
                  </View>
                ))}
              </Card>

              <Card style={styles.card}>
                <Text style={styles.cardTitle}>Informações de Pagamento</Text>
                <Text style={styles.paymentInfo}>
                  Método: {selectedTemplate.payment.method}
                </Text>
                <Text style={styles.paymentInfo}>
                  Valor: {formatCurrency(selectedTemplate.payment.amount)}
                </Text>
                {selectedTemplate.payment.installments && (
                  <Text style={styles.paymentInfo}>
                    Parcelas: {selectedTemplate.payment.installments}
                  </Text>
                )}
              </Card>
            </ScrollView>

            <View style={styles.modalActions}>
              <Button
                title="Usar Template"
                onPress={() => handleUseTemplate(selectedTemplate)}
                style={styles.useButton}
              />
            </View>
          </View>
        )}
      </Modal>
    </View>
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
    fontSize: isTablet() ? 28 : 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  addButton: {
    paddingHorizontal: getSpacing(2),
  },
  listContainer: {
    padding: getSpacing(1),
    paddingBottom: getSpacing(2),
  },
  templateItem: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: getSpacing(1),
    marginBottom: getSpacing(0.75),
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  templateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: getSpacing(0.75),
  },
  templateInfo: {
    flex: 1,
  },
  templateName: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  templateDescription: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: getSpacing(0.5),
    paddingVertical: getSpacing(0.25),
    borderRadius: 12,
    gap: getSpacing(0.25),
  },
  defaultText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.background,
    fontWeight: '500',
  },
  templateDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: getSpacing(0.75),
  },
  templateProducts: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  templateValue: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  templateActions: {
    flexDirection: 'row',
    gap: getSpacing(0.5),
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: getSpacing(0.75),
    paddingVertical: getSpacing(0.5),
    borderRadius: 6,
    gap: getSpacing(0.25),
  },
  setDefaultButton: {
    backgroundColor: COLORS.warning,
  },
  editButton: {
    backgroundColor: COLORS.primary,
  },
  deleteButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: COLORS.error,
  },
  actionButtonText: {
    fontSize: isTablet() ? 12 : 10,
    fontWeight: '500',
    color: COLORS.background,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: getSpacing(4),
  },
  emptyText: {
    fontSize: isTablet() ? 18 : 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: getSpacing(1),
    marginBottom: getSpacing(0.5),
  },
  emptySubtext: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: getSpacing(1),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: isTablet() ? 20 : 18,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  closeButton: {
    padding: getSpacing(0.5),
  },
  modalContent: {
    flex: 1,
    padding: getSpacing(1),
  },
  card: {
    marginBottom: getSpacing(1),
    padding: getSpacing(1),
  },
  cardTitle: {
    fontSize: isTablet() ? 18 : 16,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: getSpacing(1),
  },
  description: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
  productItem: {
    paddingVertical: getSpacing(0.5),
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  productName: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: '500',
    color: COLORS.text,
    marginBottom: getSpacing(0.25),
  },
  productDetails: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  productTotal: {
    fontSize: isTablet() ? 16 : 14,
    fontWeight: 'bold',
    color: COLORS.primary,
  },
  paymentInfo: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.5),
  },
  modalActions: {
    padding: getSpacing(1),
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  useButton: {
    width: '100%',
  },
});