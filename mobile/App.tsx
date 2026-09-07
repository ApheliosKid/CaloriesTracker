import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import JournalScreen from './src/screens/JournalScreen';
import CatalogScreen from './src/screens/CatalogScreen';

export type RootTabParamList = {
  Jurnal: undefined;
  Arhiva: undefined;
}
const Tab = createBottomTabNavigator<RootTabParamList>();

export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        id="mainTab"
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: '#FFFFFF',
            borderTopWidth: 1,
            borderTopColor: '#E5E7EB',
            height: 60,
            paddingBottom: 8,
          },
          tabBarActiveTintColor: '#10B981',
          tabBarInactiveTintColor: '#6B7280',
          tabBarIcon: ({ color, size }) => {
            let iconName: keyof typeof Ionicons.glyphMap = 'book-outline';

            if (route.name === 'Jurnal') {
              iconName = 'calendar-outline';
            } else if (route.name === 'Arhiva') {
              iconName = 'archive-outline';
            }

            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Jurnal" component={JournalScreen} />
        <Tab.Screen name="Arhiva" component={CatalogScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}