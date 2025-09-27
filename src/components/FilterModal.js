import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Switch
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const FilterModal = ({ 
  visible, 
  onClose, 
  onApply, 
  type = 'companies', // 'companies' or 'roles'
  currentFilters = {}
}) => {
  const [filters, setFilters] = useState({
    // Company filters
    industry: currentFilters.industry || '',
    verified: currentFilters.verified || undefined,
    sortBy: currentFilters.sortBy || 'createdAt',
    sortOrder: currentFilters.sortOrder || 'desc',
    
    // Role filters  
    location: currentFilters.location || '',
    minPackage: currentFilters.minPackage || '',
    maxPackage: currentFilters.maxPackage || '',
    jobType: currentFilters.jobType || '',
    difficulty: currentFilters.difficulty || '',
    
    // Common
    page: 1,
    limit: 20
  });

  const industries = [
    'Technology',
    'Finance', 
    'Healthcare',
    'Education',
    'Retail',
    'Manufacturing',
    'Consulting',
    'Telecommunications',
    'Automotive',
    'Energy'
  ];

  const jobTypes = ['Full-time', 'Internship', 'Part-time', 'Contract'];
  const difficulties = ['Easy', 'Medium', 'Hard', 'Expert'];
  const sortOptions = [
    { key: 'createdAt', label: 'Date Added' },
    { key: 'name', label: 'Name (A-Z)' },
    { key: 'successRate', label: 'Success Rate' }
  ];

  const handleApply = () => {
    // Clean up filters - remove empty values
    const cleanedFilters = {};
    Object.keys(filters).forEach(key => {
      if (filters[key] !== '' && filters[key] !== undefined && filters[key] !== null) {
        cleanedFilters[key] = filters[key];
      }
    });
    
    onApply(cleanedFilters);
  };

  const handleReset = () => {
    const resetFilters = {
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 20
    };
    setFilters(resetFilters);
  };

  const renderSectionHeader = (title) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  const renderOptionButtons = (options, currentValue, onSelect, keyProp = null) => (
    <View style={styles.optionsContainer}>
      {options.map((option, index) => {
        const value = keyProp ? option[keyProp] : option;
        const label = typeof option === 'object' ? option.label : option;
        const isSelected = currentValue === value;
        
        return (
          <TouchableOpacity
            key={index}
            style={[
              styles.optionButton,
              isSelected && styles.optionButtonSelected
            ]}
            onPress={() => onSelect(value)}
          >
            <Text style={[
              styles.optionButtonText,
              isSelected && styles.optionButtonTextSelected
            ]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {type === 'companies' ? 'Filter Companies' : 'Filter Roles'}
          </Text>
          <TouchableOpacity onPress={handleReset} style={styles.resetButton}>
            <Text style={styles.resetButtonText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Company-specific filters */}
          {type === 'companies' && (
            <>
              {renderSectionHeader('Industry')}
              {renderOptionButtons(
                ['All', ...industries], 
                filters.industry || 'All',
                (value) => setFilters(prev => ({ 
                  ...prev, 
                  industry: value === 'All' ? '' : value 
                }))
              )}

              {renderSectionHeader('Verification Status')}
              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>Verified Companies Only</Text>
                <Switch
                  value={filters.verified === true}
                  onValueChange={(value) => setFilters(prev => ({ 
                    ...prev, 
                    verified: value ? true : undefined 
                  }))}
                  trackColor={{ false: '#D1D5DB', true: '#4F46E5' }}
                  thumbColor={filters.verified === true ? '#FFFFFF' : '#FFFFFF'}
                />
              </View>
            </>
          )}

          {/* Role-specific filters */}
          {type === 'roles' && (
            <>
              {renderSectionHeader('Location')}
              <TextInput
                style={styles.textInput}
                placeholder="Enter location (e.g., Bangalore)"
                value={filters.location}
                onChangeText={(text) => setFilters(prev => ({ ...prev, location: text }))}
              />

              {renderSectionHeader('Package Range (LPA)')}
              <View style={styles.packageContainer}>
                <TextInput
                  style={[styles.textInput, { flex: 1, marginRight: 8 }]}
                  placeholder="Min"
                  value={filters.minPackage}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, minPackage: text }))}
                  keyboardType="numeric"
                />
                <Text style={styles.packageSeparator}>to</Text>
                <TextInput
                  style={[styles.textInput, { flex: 1, marginLeft: 8 }]}
                  placeholder="Max" 
                  value={filters.maxPackage}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, maxPackage: text }))}
                  keyboardType="numeric"
                />
              </View>

              {renderSectionHeader('Job Type')}
              {renderOptionButtons(
                ['All', ...jobTypes],
                filters.jobType || 'All',
                (value) => setFilters(prev => ({ 
                  ...prev, 
                  jobType: value === 'All' ? '' : value 
                }))
              )}

              {renderSectionHeader('Difficulty Level')}
              {renderOptionButtons(
                ['All', ...difficulties],
                filters.difficulty || 'All', 
                (value) => setFilters(prev => ({ 
                  ...prev, 
                  difficulty: value === 'All' ? '' : value 
                }))
              )}
            </>
          )}

          {/* Common Sort Options */}
          {renderSectionHeader('Sort By')}
          {renderOptionButtons(
            sortOptions,
            filters.sortBy,
            (value) => setFilters(prev => ({ ...prev, sortBy: value })),
            'key'
          )}

          {renderSectionHeader('Sort Order')}
          {renderOptionButtons(
            [
              { key: 'desc', label: 'Newest First' },
              { key: 'asc', label: 'Oldest First' }
            ],
            filters.sortOrder,
            (value) => setFilters(prev => ({ ...prev, sortOrder: value })),
            'key'
          )}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
            <Text style={styles.applyButtonText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  resetButton: {
    padding: 4,
  },
  resetButtonText: {
    color: '#4F46E5',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 20,
    marginBottom: 12,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  optionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  optionButtonSelected: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  optionButtonText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  optionButtonTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  switchLabel: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  packageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  packageSeparator: {
    fontSize: 14,
    color: '#6B7280',
    marginHorizontal: 8,
  },
  footer: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
  },
  applyButton: {
    flex: 1,
    backgroundColor: '#4F46E5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default FilterModal;
