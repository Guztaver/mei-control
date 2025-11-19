import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import OfflineApiService from '@/services/offlineApiService';
import { COLORS, getSpacing, isTablet } from '@/utils/responsive';

interface Props {
  showDetailedStatus?: boolean;
  allowManualSync?: boolean;
  style?: any;
}

export const OfflineStatus: React.FC<Props> = ({
  showDetailedStatus = false,
  allowManualSync = true,
  style,
}) => {
  const [isOnline, setIsOnline] = useState(true);
  const [queueSize, setQueueSize] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [showDetails, setShowDetails] = useState(false);
  
  const fadeAnim = new Animated.Value(0);
  const offlineApiService = OfflineApiService.getInstance();

  useEffect(() => {
    updateStatus();
    
    // Add network listener
    offlineApiService.addNetworkListener(handleNetworkChange);
    offlineApiService.addSyncListener(handleSyncComplete);

    return () => {
      offlineApiService.removeNetworkListener(handleNetworkChange);
      offlineApiService.removeSyncListener(handleSyncComplete);
    };
  }, []);

  const updateStatus = () => {
    const status = offlineApiService.getOfflineStatus();
    setIsOnline(status.isOnline);
    setQueueSize(status.queueSize);
    setIsSyncing(status.isSyncing);
  };

  const handleNetworkChange = (online: boolean) => {
    setIsOnline(online);
    
    if (online) {
      // Animate in when coming online
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      // Animate in when going offline
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  };

  const handleSyncComplete = (result: any) => {
    setIsSyncing(false);
    setSyncResult(result);
    updateStatus();
    
    // Clear sync result after 3 seconds
    setTimeout(() => setSyncResult(null), 3000);
  };

  const handleManualSync = async () => {
    if (isSyncing || isOnline) return;
    
    setIsSyncing(true);
    try {
      await offlineApiService.forceSync();
    } catch (error) {
      console.error('Manual sync failed:', error);
      setIsSyncing(false);
    }
  };

  const getStatusColor = () => {
    if (syncResult?.success) return COLORS.success;
    if (syncResult?.success === false) return COLORS.error;
    if (!isOnline) return COLORS.warning;
    return COLORS.success;
  };

  const getStatusText = () => {
    if (syncResult?.success) {
      return `Sincronizado: ${syncResult.syncedItems} itens`;
    }
    if (syncResult?.success === false) {
      return `Falha: ${syncResult.failedItems} itens`;
    }
    if (!isOnline) {
      return queueSize > 0 ? `Offline: ${queueSize} itens na fila` : 'Offline';
    }
    return 'Online';
  };

  const getStatusIcon = () => {
    if (syncResult?.success) return 'check-circle';
    if (syncResult?.success === false) return 'error';
    if (!isOnline) return 'wifi-off';
    return 'wifi';
  };

  if (isOnline && queueSize === 0 && !showDetailedStatus) {
    return null;
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }, style]}>
      <TouchableOpacity
        style={styles.statusBar}
        onPress={() => setShowDetails(!showDetails)}
        disabled={!showDetailedStatus}
      >
        <View style={styles.statusContent}>
          <MaterialIcons
            name={getStatusIcon()}
            size={isTablet() ? 20 : 16}
            color={getStatusColor()}
          />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
          
          {isSyncing && (
            <Text style={styles.syncingText}>Sincronizando...</Text>
          )}
          
          {showDetailedStatus && (
            <MaterialIcons
              name={showDetails ? 'expand-less' : 'expand-more'}
              size={16}
              color={COLORS.textSecondary}
            />
          )}
        </View>
        
        {allowManualSync && !isOnline && queueSize > 0 && !isSyncing && (
          <TouchableOpacity
            style={styles.syncButton}
            onPress={handleManualSync}
          >
            <MaterialIcons name="sync" size={16} color={COLORS.primary} />
            <Text style={styles.syncButtonText}>Sincronizar</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>

      {showDetails && showDetailedStatus && (
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status:</Text>
            <Text style={styles.detailValue}>{isOnline ? 'Online' : 'Offline'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Itens na fila:</Text>
            <Text style={styles.detailValue}>{queueSize}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Sincronizando:</Text>
            <Text style={styles.detailValue}>{isSyncing ? 'Sim' : 'Não'}</Text>
          </View>
          
          {syncResult && (
            <View style={styles.syncResultContainer}>
              <Text style={styles.syncResultTitle}>Última Sincronização:</Text>
              <Text style={[
                styles.syncResultText,
                { color: syncResult.success ? COLORS.success : COLORS.error }
              ]}>
                {syncResult.success ? 'Sucesso' : 'Falha'}
              </Text>
              {syncResult.syncedItems > 0 && (
                <Text style={styles.syncResultDetail}>
                  {syncResult.syncedItems} itens sincronizados
                </Text>
              )}
              {syncResult.failedItems > 0 && (
                <Text style={styles.syncResultDetail}>
                  {syncResult.failedItems} itens falharam
                </Text>
              )}
            </View>
          )}
        </View>
      )}
    </Animated.View>
  );
};

// Hook for offline status
export const useOfflineStatus = () => {
  const [status, setStatus] = useState({
    isOnline: true,
    queueSize: 0,
    isSyncing: false,
  });

  const offlineApiService = OfflineApiService.getInstance();

  useEffect(() => {
    const updateStatus = () => {
      const currentStatus = offlineApiService.getOfflineStatus();
      setStatus(currentStatus);
    };

    updateStatus();
    offlineApiService.addNetworkListener(updateStatus);
    offlineApiService.addSyncListener(updateStatus);

    return () => {
      offlineApiService.removeNetworkListener(updateStatus);
      offlineApiService.removeSyncListener(updateStatus);
    };
  }, []);

  const forceSync = async () => {
    return offlineApiService.forceSync();
  };

  const getQueueItems = () => {
    return offlineApiService.getOfflineQueue();
  };

  const clearQueue = async () => {
    await offlineApiService.clearOfflineQueue();
  };

  return {
    ...status,
    forceSync,
    getQueueItems,
    clearQueue,
  };
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: getSpacing(1),
    paddingVertical: getSpacing(0.75),
  },
  statusContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusText: {
    fontSize: isTablet() ? 14 : 12,
    fontWeight: '500',
    marginLeft: getSpacing(0.5),
    flex: 1,
  },
  syncingText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginLeft: getSpacing(0.5),
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: getSpacing(0.75),
    paddingVertical: getSpacing(0.5),
    backgroundColor: COLORS.background,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  syncButtonText: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.primary,
    fontWeight: '500',
    marginLeft: getSpacing(0.25),
  },
  detailsContainer: {
    paddingHorizontal: getSpacing(1),
    paddingBottom: getSpacing(1),
    backgroundColor: COLORS.background,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: getSpacing(0.25),
  },
  detailLabel: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.textSecondary,
  },
  detailValue: {
    fontSize: isTablet() ? 14 : 12,
    color: COLORS.text,
    fontWeight: '500',
  },
  syncResultContainer: {
    marginTop: getSpacing(0.5),
    paddingTop: getSpacing(0.5),
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  syncResultTitle: {
    fontSize: isTablet() ? 12 : 10,
    color: COLORS.textSecondary,
    marginBottom: getSpacing(0.25),
  },
  syncResultText: {
    fontSize: isTablet() ? 12 : 10,
    fontWeight: '600',
  },
  syncResultDetail: {
    fontSize: isTablet() ? 10 : 8,
    color: COLORS.textSecondary,
    marginTop: getSpacing(0.25),
  },
});

export default OfflineStatus;