import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Alert,
    Modal,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { PixStackParamList } from '@/navigation/types';
import { MaterialIcons } from '@expo/vector-icons';

import { Card } from '@/components/common/Card';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

import { useGetPixKeysQuery, useAddPixKeyMutation, useDeletePixKeyMutation } from '@/store/api/pixApi';
import { PixKey } from '@/types/pix';

import { COLORS, SPACING } from '@/utils/constants';
import { getSpacing, isTablet } from '@/utils/responsive';

type Props = NativeStackScreenProps<PixStackParamList, 'PixKeys'>;

export const PixKeysScreen: React.FC<Props> = ({ navigation }) => {
    const [modalVisible, setModalVisible] = useState(false);
    const [newKeyType, setNewKeyType] = useState<PixKey['type']>('cpf');
    const [newKeyValue, setNewKeyValue] = useState('');

    const { data: pixKeys, isLoading: keysLoading } = useGetPixKeysQuery();
    const [addPixKey, { isLoading: isAdding }] = useAddPixKeyMutation();
    const [deletePixKey, { isLoading: isDeleting }] = useDeletePixKeyMutation();

    const handleAddKey = async () => {
        if (!newKeyValue.trim()) {
            Alert.alert('Erro', 'Informe a chave PIX');
            return;
        }

        try {
            await addPixKey({
                type: newKeyType,
                value: newKeyValue,
                isDefault: pixKeys && pixKeys.length === 0 ? true : false,
            }).unwrap();

            setModalVisible(false);
            setNewKeyValue('');
            Alert.alert('Sucesso', 'Chave PIX cadastrada com sucesso!');
        } catch (error) {
            Alert.alert('Erro', 'Não foi possível cadastrar a chave PIX.');
        }
    };

    const handleDeleteKey = (id: string) => {
        Alert.alert(
            'Confirmar exclusão',
            'Tem certeza que deseja excluir esta chave PIX?',
            [
                { text: 'Cancelar', style: 'cancel' },
                {
                    text: 'Excluir',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await deletePixKey(id).unwrap();
                        } catch (error) {
                            Alert.alert('Erro', 'Não foi possível excluir a chave PIX.');
                        }
                    },
                },
            ]
        );
    };

    const getKeyIcon = (type: PixKey['type']) => {
        switch (type) {
            case 'cpf': return 'person';
            case 'cnpj': return 'business';
            case 'email': return 'email';
            case 'phone': return 'phone';
            case 'random': return 'vpn-key';
            default: return 'vpn-key';
        }
    };

    if (keysLoading) {
        return <LoadingSpinner fullScreen text="Carregando chaves..." />;
    }

    return (
        <View style={styles.container}>
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <Text style={styles.title}>Minhas Chaves</Text>
                    <Text style={styles.subtitle}>Gerencie suas chaves PIX para receber pagamentos</Text>
                </View>

                <View style={styles.keysList}>
                    {pixKeys && pixKeys.length > 0 ? (
                        pixKeys.map((key) => (
                            <Card key={key.id} style={styles.keyCard}>
                                <View style={styles.keyIconContainer}>
                                    <MaterialIcons name={getKeyIcon(key.type)} size={24} color={COLORS.primary} />
                                </View>
                                <View style={styles.keyInfo}>
                                    <Text style={styles.keyType}>{key.type.toUpperCase()}</Text>
                                    <Text style={styles.keyValue}>{key.value}</Text>
                                    {key.isDefault && (
                                        <View style={styles.defaultBadge}>
                                            <Text style={styles.defaultText}>Padrão</Text>
                                        </View>
                                    )}
                                </View>
                                <TouchableOpacity
                                    onPress={() => handleDeleteKey(key.id)}
                                    style={styles.deleteButton}
                                >
                                    <MaterialIcons name="delete-outline" size={24} color={COLORS.error} />
                                </TouchableOpacity>
                            </Card>
                        ))
                    ) : (
                        <Card style={styles.emptyCard}>
                            <MaterialIcons name="vpn-key" size={48} color={COLORS.textSecondary} />
                            <Text style={styles.emptyTitle}>Nenhuma chave cadastrada</Text>
                            <Text style={styles.emptyDescription}>
                                Cadastre uma chave PIX para começar a receber pagamentos
                            </Text>
                        </Card>
                    )}
                </View>
            </ScrollView>

            <View style={styles.footer}>
                <Button
                    title="Nova Chave"
                    onPress={() => setModalVisible(true)}
                    icon={<MaterialIcons name="add" size={24} color={COLORS.background} />}
                    style={styles.addButton}
                />
            </View>

            <Modal
                visible={modalVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Nova Chave PIX</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <MaterialIcons name="close" size={24} color={COLORS.text} />
                            </TouchableOpacity>
                        </View>

                        <View style={styles.typeSelector}>
                            {(['cpf', 'email', 'phone', 'random'] as const).map((type) => (
                                <TouchableOpacity
                                    key={type}
                                    style={[
                                        styles.typeButton,
                                        newKeyType === type && styles.typeButtonActive,
                                    ]}
                                    onPress={() => setNewKeyType(type)}
                                >
                                    <Text
                                        style={[
                                            styles.typeButtonText,
                                            newKeyType === type && styles.typeButtonTextActive,
                                        ]}
                                    >
                                        {type.toUpperCase()}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>

                        <Input
                            label="Chave"
                            value={newKeyValue}
                            onChangeText={setNewKeyValue}
                            placeholder={
                                newKeyType === 'cpf' ? '000.000.000-00' :
                                    newKeyType === 'email' ? 'exemplo@email.com' :
                                        newKeyType === 'phone' ? '(00) 00000-0000' :
                                            'Chave aleatória'
                            }
                            autoCapitalize="none"
                        />

                        <Button
                            title="Cadastrar"
                            onPress={handleAddKey}
                            loading={isAdding}
                            style={styles.modalButton}
                        />
                    </View>
                </View>
            </Modal>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        flex: 1,
    },
    header: {
        padding: getSpacing(2),
    },
    title: {
        fontSize: isTablet() ? 28 : 24,
        fontWeight: 'bold',
        color: COLORS.text,
        marginBottom: getSpacing(0.5),
    },
    subtitle: {
        fontSize: isTablet() ? 16 : 14,
        color: COLORS.textSecondary,
    },
    keysList: {
        padding: getSpacing(1),
        gap: getSpacing(1),
    },
    keyCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: getSpacing(1.5),
    },
    keyIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: COLORS.surface,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: getSpacing(1.5),
    },
    keyInfo: {
        flex: 1,
    },
    keyType: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginBottom: 2,
    },
    keyValue: {
        fontSize: 16,
        fontWeight: '500',
        color: COLORS.text,
    },
    defaultBadge: {
        backgroundColor: COLORS.success,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        alignSelf: 'flex-start',
        marginTop: 4,
    },
    defaultText: {
        fontSize: 10,
        color: COLORS.background,
        fontWeight: 'bold',
    },
    deleteButton: {
        padding: getSpacing(1),
    },
    emptyCard: {
        alignItems: 'center',
        padding: getSpacing(3),
        marginTop: getSpacing(2),
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: COLORS.text,
        marginTop: getSpacing(1),
        marginBottom: getSpacing(0.5),
    },
    emptyDescription: {
        fontSize: 14,
        color: COLORS.textSecondary,
        textAlign: 'center',
    },
    footer: {
        padding: getSpacing(2),
        borderTopWidth: 1,
        borderTopColor: COLORS.border,
        backgroundColor: COLORS.background,
    },
    addButton: {
        width: '100%',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: COLORS.background,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        padding: getSpacing(2),
        minHeight: '50%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: getSpacing(2),
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    typeSelector: {
        flexDirection: 'row',
        marginBottom: getSpacing(2),
        gap: getSpacing(1),
    },
    typeButton: {
        flex: 1,
        paddingVertical: getSpacing(1),
        alignItems: 'center',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    typeButtonActive: {
        backgroundColor: COLORS.primary,
        borderColor: COLORS.primary,
    },
    typeButtonText: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.textSecondary,
    },
    typeButtonTextActive: {
        color: COLORS.background,
    },
    modalButton: {
        marginTop: getSpacing(2),
        width: '100%',
    },
});
