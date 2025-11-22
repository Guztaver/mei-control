import React, { useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Modal,
  View,
  Pressable,
  Platform,
  Alert,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, SIZES, SPACING } from '@/utils/constants';

interface DatePickerProps {
  label: string;
  value: string;
  onChangeText: (date: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  minimumDate?: Date;
  maximumDate?: Date;
  mode?: 'date' | 'time' | 'datetime';
}

export const DatePicker: React.FC<DatePickerProps> = ({
  label,
  value,
  onChangeText,
  placeholder = 'Selecione uma data',
  error,
  disabled = false,
  minimumDate,
  maximumDate,
  mode = 'date',
}) => {
  const [show, setShow] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date>(() => {
    if (value) {
      const [year, month, day] = value.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      if (!isNaN(date.getTime()) && year >= 1900) {
        return date;
      }
    }
    return new Date();
  });

  React.useEffect(() => {
    if (value) {
      const [year, month, day] = value.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      if (!isNaN(date.getTime()) && year >= 1900) {
        setCurrentDate(date);
      }
    }
  }, [value]);

  const formatDateForDisplay = (dateString: string): string => {
    if (!dateString) return placeholder;

    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    if (isNaN(date.getTime())) return placeholder;

    return `${day.toString().padStart(2, '0')}/${month.toString().padStart(2, '0')}/${year}`;
  };

  const formatDateForAPI = (date: Date): string => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${year}-${month}-${day}`;
  };

  const showDatePicker = () => {
    if (disabled) return;

    // For iOS, we can show the modal directly
    if (Platform.OS === 'ios') {
      setShow(true);
    } else {
      // For Android, we show the system picker
      setShow(true);
    }
  };

  const onChange = (event: any, selectedDate?: Date) => {
    setShow(false);

    if (Platform.OS === 'android' && event.type === 'dismissed') {
      return;
    }

    if (selectedDate) {
      setCurrentDate(selectedDate);
      onChangeText(formatDateForAPI(selectedDate));
    }
  };

  const handleConfirm = () => {
    onChangeText(formatDateForAPI(currentDate));
    setShow(false);
  };

  const handleCancel = () => {
    setShow(false);
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TouchableOpacity
        onPress={showDatePicker}
        style={[
          styles.dateInput,
          error && styles.dateInputError,
          disabled && styles.dateInputDisabled,
        ]}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <Text style={[
          styles.dateText,
          !value && styles.placeholderText,
        ]}>
          {formatDateForDisplay(value)}
        </Text>
      </TouchableOpacity>

      {error && <Text style={styles.errorText}>{error}</Text>}

      {Platform.OS === 'ios' && (
        <Modal
          visible={show}
          transparent={true}
          animationType="slide"
          onRequestClose={handleCancel}
        >
          <Pressable style={styles.modalOverlay} onPress={handleCancel}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={handleCancel}>
                  <Text style={styles.cancelButton}>Cancelar</Text>
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Selecionar Data</Text>
                <TouchableOpacity onPress={handleConfirm}>
                  <Text style={styles.confirmButton}>Confirmar</Text>
                </TouchableOpacity>
              </View>

              <DateTimePicker
                value={currentDate}
                mode={mode}
                display="spinner"
                onChange={(_, selectedDate) => {
                  if (selectedDate) {
                    setCurrentDate(selectedDate);
                  }
                }}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                locale="pt-BR"
                style={styles.datePicker}
              />
            </View>
          </Pressable>
        </Modal>
      )}

      {Platform.OS === 'android' && show && (
        <DateTimePicker
          value={currentDate}
          mode={mode}
          display="default"
          onChange={onChange}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          locale="pt-BR"
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: SIZES.medium,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  dateInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
    minHeight: 44,
    justifyContent: 'center',
  },
  dateInputError: {
    borderColor: COLORS.error,
  },
  dateInputDisabled: {
    backgroundColor: COLORS.surface,
  },
  dateText: {
    fontSize: SIZES.medium,
    color: COLORS.text,
  },
  placeholderText: {
    color: COLORS.textSecondary,
  },
  errorText: {
    fontSize: SIZES.small,
    color: COLORS.error,
    marginTop: SPACING.xs,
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
    paddingBottom: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: SIZES.large,
    fontWeight: '600',
    color: COLORS.text,
  },
  cancelButton: {
    fontSize: SIZES.medium,
    color: COLORS.textSecondary,
  },
  confirmButton: {
    fontSize: SIZES.medium,
    color: COLORS.primary,
    fontWeight: '600',
  },
  datePicker: {
    marginTop: SPACING.lg,
  },
});