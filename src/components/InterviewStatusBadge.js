import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import interviewService from '../api/interviewService';

const InterviewStatusBadge = ({ status, size = 'medium', showIcon = true, showLabel = true }) => {
  const statusInfo = interviewService.getStatusInfo(status);
  
  const sizes = {
    small: {
      container: { paddingHorizontal: 6, paddingVertical: 3 },
      text: { fontSize: 10 },
      icon: 12
    },
    medium: {
      container: { paddingHorizontal: 8, paddingVertical: 4 },
      text: { fontSize: 12 },
      icon: 14
    },
    large: {
      container: { paddingHorizontal: 12, paddingVertical: 6 },
      text: { fontSize: 14 },
      icon: 16
    }
  };

  const sizeStyle = sizes[size] || sizes.medium;

  return (
    <View style={[
      styles.container,
      sizeStyle.container,
      { backgroundColor: statusInfo.backgroundColor }
    ]}>
      {showIcon && (
        <Icon
          name={statusInfo.icon}
          size={sizeStyle.icon}
          color={statusInfo.color}
          style={showLabel ? styles.icon : null}
        />
      )}
      {showLabel && (
        <Text style={[
          styles.text,
          sizeStyle.text,
          { color: statusInfo.color }
        ]}>
          {statusInfo.label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  icon: {
    marginRight: 4,
  },
  text: {
    fontWeight: '600',
  },
});

export default InterviewStatusBadge;
