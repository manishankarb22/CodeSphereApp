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
  Alert,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import placementsService from '../api/placementsService';
import FilterModal from '../components/FilterModal';

const PlacementsHomeScreen = ({ navigation }) => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    industry: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    verified: undefined
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    hasNext: false,
    hasPrev: false
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);

  useEffect(() => {
    loadCompanies();
  }, [filters]);

  useEffect(() => {
    // Debounce search
    const timeoutId = setTimeout(() => {
      if (searchQuery !== undefined) {
        loadCompanies(true);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery]);

  const loadCompanies = async (resetPage = true) => {
    try {
      const page = resetPage ? 1 : pagination.currentPage;
      setLoading(resetPage);

      // Filter out empty/null values
      const requestParams = {
        search: searchQuery || undefined,
        ...filters,
        page,
        limit: 20
      };
      
      // Remove empty string values
      Object.keys(requestParams).forEach(key => {
        if (requestParams[key] === '' || requestParams[key] === null) {
          delete requestParams[key];
        }
      });

      const response = await placementsService.getCompanies(requestParams);

      if (response.success) {
        const newCompanies = response.data.companies;
        setCompanies(resetPage ? newCompanies : [...companies, ...newCompanies]);
        setPagination(response.data.pagination);
      } else {
        Alert.alert('Error', response.message);
      }
    } catch (error) {
      console.error('Load companies error:', error);
      Alert.alert('Error', 'Failed to load companies');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const loadMoreCompanies = async () => {
    if (pagination.hasNext && !loadingMore) {
      setLoadingMore(true);
      setPagination(prev => ({ ...prev, currentPage: prev.currentPage + 1 }));
      await loadCompanies(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadCompanies(true);
  };

  const handleCompanyPress = (company) => {
    navigation.navigate('CompanyRoles', {
      companyId: company._id,
      companyName: company.name
    });
  };

  const handleFilterPress = () => {
    setShowFilterModal(true);
  };

  const handleApplyFilters = (newFilters) => {
    setFilters(newFilters);
    setShowFilterModal(false);
  };

  const getIndustryIcon = (industry) => {
    const icons = {
      'Technology': '💻',
      'Finance': '💰',
      'Healthcare': '🏥',
      'Education': '📚',
      'Retail': '🛒',
      'Manufacturing': '🏭',
      'Consulting': '👔',
      'Telecommunications': '📡',
      'Automotive': '🚗',
      'Energy': '⚡'
    };
    return icons[industry] || '🏢';
  };

  const renderCompanyCard = ({ item: company }) => (
    <TouchableOpacity
      style={styles.companyCard}
      onPress={() => handleCompanyPress(company)}
      activeOpacity={0.7}
    >
      <View style={styles.companyHeader}>
        <View style={styles.companyLogoContainer}>
          {company.logoUrl ? (
            <Image source={{ uri: company.logoUrl }} style={styles.companyLogo} />
          ) : (
            <Text style={styles.companyLogoText}>
              {getIndustryIcon(company.industry)}
            </Text>
          )}
        </View>
        
        <View style={styles.companyInfo}>
          <View style={styles.companyTitleRow}>
            <Text style={styles.companyName} numberOfLines={1}>
              {company.name}
            </Text>
            {company.isVerified && (
              <MaterialIcons name="verified" size={16} color="#10B981" />
            )}
          </View>
          
          <Text style={styles.companyIndustry} numberOfLines={1}>
            {company.industry}
          </Text>
          
          {company.headquarters && (
            <View style={styles.locationContainer}>
              <MaterialIcons name="location-on" size={14} color="#6B7280" />
              <Text style={styles.locationText} numberOfLines={1}>
                {company.headquarters}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.companyActions}>
          <MaterialIcons name="chevron-right" size={24} color="#9CA3AF" />
        </View>
      </View>

      <View style={styles.companyStats}>
        <View style={styles.statItem}>
          <MaterialIcons name="work" size={16} color="#6B7280" />
          <Text style={styles.statText}>
            {company.rolesCount} {company.rolesCount === 1 ? 'Role' : 'Roles'}
          </Text>
        </View>

        <View style={styles.statItem}>
          <MaterialIcons name="trending-up" size={16} color="#6B7280" />
          <Text style={styles.statText}>
            {company.avgSuccessRate}% Success Rate
          </Text>
        </View>

        {company.averageRating > 0 && (
          <View style={styles.statItem}>
            <MaterialIcons name="star" size={16} color="#F59E0B" />
            <Text style={styles.statText}>
              {company.averageRating}
            </Text>
          </View>
        )}
      </View>

      {company.description && (
        <Text style={styles.companyDescription} numberOfLines={2}>
          {company.description}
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
        
        <Text style={styles.headerTitle}>Placements</Text>
        
        <TouchableOpacity onPress={handleFilterPress} style={styles.filterButton}>
          <MaterialIcons name="filter-list" size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={20} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search companies..."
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
          <Text style={styles.overviewLabel}>Total Companies</Text>
        </View>
        
        <View style={styles.overviewCard}>
          <Text style={styles.overviewNumber}>
            {companies.reduce((sum, company) => sum + (company.rolesCount || 0), 0)}
          </Text>
          <Text style={styles.overviewLabel}>Active Roles</Text>
        </View>
        
        <View style={styles.overviewCard}>
          <Text style={styles.overviewNumber}>
            {Math.round(
              companies.reduce((sum, company) => sum + (company.avgSuccessRate || 0), 0) / 
              Math.max(companies.length, 1)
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
        <Text style={styles.loadingText}>Loading more companies...</Text>
      </View>
    );
  };

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyEmoji}>🏢</Text>
      <Text style={styles.emptyTitle}>No Companies Found</Text>
      <Text style={styles.emptyDescription}>
        {searchQuery ? 
          `No companies match "${searchQuery}"` : 
          'No companies available at the moment'
        }
      </Text>
      <TouchableOpacity style={styles.retryButton} onPress={() => loadCompanies(true)}>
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
          <Text style={styles.loadingText}>Loading companies...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      
      <FlatList
        data={companies}
        keyExtractor={(item) => item._id}
        renderItem={renderCompanyCard}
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
        onEndReached={loadMoreCompanies}
        onEndReachedThreshold={0.1}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmptyComponent}
      />
      
      <FilterModal
        visible={showFilterModal}
        type="companies"
        currentFilters={filters}
        onClose={() => setShowFilterModal(false)}
        onApply={handleApplyFilters}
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    marginBottom: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 20,
  },
  filterButton: {
    padding: 4,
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
  companyCard: {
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
  companyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  companyLogoContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  companyLogo: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  companyLogoText: {
    fontSize: 24,
  },
  companyInfo: {
    flex: 1,
  },
  companyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  companyName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  companyIndustry: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 12,
    color: '#6B7280',
    flex: 1,
  },
  companyActions: {
    marginLeft: 8,
  },
  companyStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 8,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  companyDescription: {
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

export default PlacementsHomeScreen;
