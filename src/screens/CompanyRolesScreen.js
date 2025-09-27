import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import placementsService from '../api/placementsService';

const CompanyRolesScreen = ({ navigation, route }) => {
  const { companyId, companyName } = route.params;

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    location: '',
    jobType: '',
    difficulty: '',
    sortBy: 'postedDate',
    sortOrder: 'desc'
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false
  });
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    loadRoles();
  }, [filters]);

  useEffect(() => {
    // Debounce search
    const timeoutId = setTimeout(() => {
      if (searchQuery !== undefined) {
        loadRoles(true);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const loadRoles = async (resetPage = true) => {
    try {
      const page = resetPage ? 1 : pagination.currentPage;
      setLoading(resetPage);

      const response = await placementsService.getCompanyRoles(companyId, {
        search: searchQuery,
        ...filters,
        page,
        limit: 20
      });

      if (response.success) {
        const newRoles = response.data.roles;
        setRoles(resetPage ? newRoles : [...roles, ...newRoles]);
        setPagination(response.data.pagination);
      } else {
        Alert.alert('Error', response.message);
      }
    } catch (error) {
      console.error('Load roles error:', error);
      Alert.alert('Error', 'Failed to load roles');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const loadMoreRoles = async () => {
    if (pagination.hasNext && !loadingMore) {
      setLoadingMore(true);
      setPagination(prev => ({ ...prev, currentPage: prev.currentPage + 1 }));
      await loadRoles(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadRoles(true);
  };

  const handleRolePress = (role) => {
    navigation.navigate('RoleDetails', {
      roleId: role._id,
      roleName: role.title,
      companyName: companyName
    });
  };

  const handleFilterPress = () => {
    Alert.alert('Filters', 'Filter functionality coming soon!');
  };

  const getDifficultyColor = (difficulty) => {
    const colors = {
      'Easy': '#10B981',
      'Medium': '#F59E0B',
      'Hard': '#EF4444',
      'Expert': '#8B5CF6'
    };
    return colors[difficulty] || '#6B7280';
  };

  const getJobTypeIcon = (jobType) => {
    const icons = {
      'Full-time': '💼',
      'Internship': '📚',
      'Part-time': '🕐',
      'Contract': '📄'
    };
    return icons[jobType] || '💼';
  };

  const renderRoleCard = ({ item: role }) => (
    <TouchableOpacity
      style={styles.roleCard}
      onPress={() => handleRolePress(role)}
      activeOpacity={0.7}
    >
      <View style={styles.roleHeader}>
        <View style={styles.roleInfo}>
          <View style={styles.roleTitleRow}>
            <Text style={styles.roleTitle} numberOfLines={2}>
              {role.title}
            </Text>
            {role.shouldShowVerificationBadge && (
              <MaterialIcons name="verified" size={16} color="#10B981" />
            )}
          </View>
          
          <View style={styles.roleLocation}>
            <MaterialIcons name="location-on" size={14} color="#6B7280" />
            <Text style={styles.locationText} numberOfLines={1}>
              {role.location} • {role.workMode || 'On-site'}
            </Text>
          </View>
        </View>

        <View style={styles.roleActions}>
          <Text style={styles.jobTypeEmoji}>
            {getJobTypeIcon(role.jobType)}
          </Text>
          <MaterialIcons name="chevron-right" size={20} color="#9CA3AF" />
        </View>
      </View>

      <View style={styles.rolePackage}>
        <MaterialIcons name="payments" size={16} color="#059669" />
        <Text style={styles.packageText}>
          {placementsService.formatPackageRange(role.package)}
        </Text>
        <Text style={styles.packagePeriod}>
          {role.jobType === 'Internship' ? '/month' : '/year'}
        </Text>
      </View>

      <View style={styles.roleStats}>
        <View style={styles.statChip}>
          <MaterialIcons name="schedule" size={14} color="#6B7280" />
          <Text style={styles.statText}>
            {placementsService.getTimeAgo(role.postedDate)}
          </Text>
        </View>

        <View style={[styles.statChip, { backgroundColor: getDifficultyColor(role.difficultyLevel) + '20' }]}>
          <Text style={[styles.statText, { color: getDifficultyColor(role.difficultyLevel) }]}>
            {role.difficultyLevel}
          </Text>
        </View>

        {role.reviewsCount > 0 && (
          <View style={styles.statChip}>
            <MaterialIcons name="star" size={14} color="#F59E0B" />
            <Text style={styles.statText}>
              {role.averageRating} ({role.reviewsCount})
            </Text>
          </View>
        )}

        <View style={styles.statChip}>
          <MaterialIcons name="trending-up" size={14} color="#10B981" />
          <Text style={styles.statText}>
            {role.successRate}% Success
          </Text>
        </View>
      </View>

      {role.requiredSkills && role.requiredSkills.length > 0 && (
        <View style={styles.skillsContainer}>
          <Text style={styles.skillsLabel}>Skills:</Text>
          <View style={styles.skillsList}>
            {role.requiredSkills.slice(0, 3).map((skillObj, index) => (
              <View key={index} style={styles.skillChip}>
                <Text style={styles.skillText}>{skillObj.skill}</Text>
              </View>
            ))}
            {role.requiredSkills.length > 3 && (
              <View style={styles.skillChip}>
                <Text style={styles.skillText}>+{role.requiredSkills.length - 3}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {role.description && (
        <Text style={styles.roleDescription} numberOfLines={2}>
          {role.description}
        </Text>
      )}
    </TouchableOpacity>
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <MaterialIcons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>{companyName}</Text>
          <Text style={styles.headerSubtitle}>Open Positions</Text>
        </View>
        
        <TouchableOpacity onPress={handleFilterPress} style={styles.filterButton}>
          <MaterialIcons name="filter-list" size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={20} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search roles..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialIcons name="clear" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.statsOverview}>
        <View style={styles.overviewCard}>
          <Text style={styles.overviewNumber}>{pagination.totalCount || 0}</Text>
          <Text style={styles.overviewLabel}>Open Roles</Text>
        </View>
        
        <View style={styles.overviewCard}>
          <Text style={styles.overviewNumber}>
            {roles.filter(role => role.reviewsCount > 0).length}
          </Text>
          <Text style={styles.overviewLabel}>With Reviews</Text>
        </View>
        
        <View style={styles.overviewCard}>
          <Text style={styles.overviewNumber}>
            {Math.round(
              roles.reduce((sum, role) => sum + (role.successRate || 0), 0) / 
              Math.max(roles.length, 1)
            )}%
          </Text>
          <Text style={styles.overviewLabel}>Avg Success</Text>
        </View>
      </View>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color="#6200ee" />
        <Text style={styles.loadingText}>Loading more roles...</Text>
      </View>
    );
  };

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyEmoji}>💼</Text>
      <Text style={styles.emptyTitle}>No Roles Found</Text>
      <Text style={styles.emptyDescription}>
        {searchQuery ? 
          `No roles match "${searchQuery}" at ${companyName}` : 
          `${companyName} has no open positions at the moment`
        }
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => loadRoles(true)}>
        <Text style={styles.retryButtonText}>Retry</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6200ee" />
          <Text style={styles.loadingText}>Loading roles...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      
      <FlatList
        data={roles}
        keyExtractor={(item) => item._id}
        renderItem={renderRoleCard}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6200ee']}
            tintColor="#6200ee"
          />
        }
        onEndReached={loadMoreRoles}
        onEndReachedThreshold={0.1}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmptyComponent}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    marginBottom: 16,
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  filterButton: {
    padding: 4,
    marginLeft: 12,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1F2937',
  },
  statsOverview: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  overviewCard: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  overviewNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  overviewLabel: {
    fontSize: 11,
    color: '#6B7280',
    textAlign: 'center',
  },
  listContainer: {
    paddingTop: 16,
  },
  roleCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
    borderRadius: 16,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  roleHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  roleInfo: {
    flex: 1,
  },
  roleTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 6,
  },
  roleTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    lineHeight: 22,
  },
  roleLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 13,
    color: '#6B7280',
    flex: 1,
  },
  roleActions: {
    alignItems: 'center',
    marginLeft: 12,
  },
  jobTypeEmoji: {
    fontSize: 20,
    marginBottom: 4,
  },
  rolePackage: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 6,
  },
  packageText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
    flex: 1,
  },
  packagePeriod: {
    fontSize: 12,
    color: '#6B7280',
  },
  roleStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  skillsContainer: {
    marginBottom: 8,
  },
  skillsLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 6,
  },
  skillsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  skillChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  skillText: {
    fontSize: 11,
    color: '#4F46E5',
    fontWeight: '500',
  },
  roleDescription: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingFooter: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  retryButton: {
    backgroundColor: '#6200ee',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CompanyRolesScreen;
