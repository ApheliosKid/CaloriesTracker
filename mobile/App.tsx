import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Button, Image, ActivityIndicator, ScrollView, Alert, Animated } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { PieChart } from 'react-native-gifted-charts'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL || 'https://calories-tracker-ten-iota.vercel.app/';

interface NutritionItem{
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

const FadeInUp = ({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: any }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        friction: 7,
        tension: 40,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[style, { opacity: fadeAnim, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
};
export default function App() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  //const [result, setResult] = useState<any>(null);
  const [items, setItems] = useState<NutritionItem[]>([]);
  const uploadImage = async (uri: string) => {
    setImageUri(uri);
    setLoading(true);
    setItems([]);

    try {
      const formData = new FormData();

      
      if (uri.startsWith('blob:') || uri.startsWith('data:') || uri.startsWith('http')) {
        const response = await fetch(uri);
        const blob = await response.blob();
        formData.append('file', blob, 'photo.jpg');
      } else {
        formData.append('file', {
          uri: uri,
          name: 'photo.jpg',
          type: 'image/jpeg',
        } as any);
      }

      const response = await fetch(BACKEND_URL as string, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (Array.isArray(data)) {
        setItems(data);
      } else if (data && typeof data === 'object') {
        setItems([data]);
      }
    } catch (error) {
      alert('Eroare la conectare cu serverul!');
    } finally {
      setLoading(false);
    }
  };
  
  const pickImage = async () => {
    let pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });

    if(!pickerResult.canceled){
      uploadImage(pickerResult.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

    if(!permissionResult.granted){
      Alert.alert('Permisiune refuzata', 'Trebuie acces la camera');
      return;
    }

    let cameraResult = await ImagePicker.launchCameraAsync({
      quality: 0.8,
    });

    if(!cameraResult.canceled){
      uploadImage(cameraResult.assets[0].uri);
    }
  };

  const totalCalories = items.reduce((sum, i) => sum + (i.calories || 0), 0);
  const totalProtein = items.reduce((sum, i) => sum + (i.protein_g || 0), 0);
  const totalCarbs = items.reduce((sum, i) => sum + (i.carbs_g || 0), 0);
  const totalFat = items.reduce((sum, i) => sum + (i.fat_g || 0), 0);

  const pieData = [
    { value: totalProtein, color: '#3B82F6', text: 'Proteine' },
    { value: totalCarbs, color: '#F59E0B', text: 'Carbohidrați' },
    { value: totalFat, color: '#EF4444', text: 'Grăsimi' },
  ].filter(item => item.value > 0);


  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>Calories Tracker AI 🍎</Text>

          <View style={styles.buttonRow}>
            <View style={styles.btnFlex}>
              <Button title="📸 Cameră" onPress={takePhoto} />
            </View>
            <View style={{ width: 10 }} />
            <View style={styles.btnFlex}>
              <Button title="🖼️ Galerie" color="#555" onPress={pickImage} />
            </View>
          </View>

          {imageUri && <Image source={{ uri: imageUri }} style={styles.imagePreview} />}

          {/* LOADER PROFESIONAL */}
          {loading && (
            <FadeInUp delay={100} style={styles.loadingBox}>
              <View style={styles.loaderCircle}>
                <ActivityIndicator size="large" color="#3B82F6" />
              </View>
              <Text style={styles.loadingTitle}>Analizăm farfuria...</Text>
              <Text style={styles.loadingSubtext}>Identificăm ingredientele și calculează macronutrienții</Text>
            </FadeInUp>
          )}

          {/* REZULTATE ANIMATE ÎN CASCADĂ */}
          {items.length > 0 && !loading && (
            <View style={styles.resultsContainer}>
              
              {/* Chart-ul apare primul */}
              <FadeInUp delay={100}>
                <View style={styles.chartCard}>
                  <Text style={styles.cardTitle}>Nutrienți Totali</Text>
                  
                  <View style={styles.chartWrapper}>
                    <PieChart
                      data={pieData.length > 0 ? pieData : [{ value: 1, color: '#E5E7EB' }]}
                      donut
                      sectionAutoFocus
                      radius={75}
                      innerRadius={55}
                      innerCircleColor={'#ffffff'}
                      centerLabelComponent={() => (
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#111827' }}>{totalCalories}</Text>
                          <Text style={{ fontSize: 12, color: '#6B7280', fontWeight: '500' }}>kcal</Text>
                        </View>
                      )}
                    />
                  </View>

                  {/* Legenda de culori */}
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.dot, { backgroundColor: '#3B82F6' }]} />
                      <Text style={styles.legendText}>Prot: {totalProtein.toFixed(1)}g</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
                      <Text style={styles.legendText}>Carb: {totalCarbs.toFixed(1)}g</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.dot, { backgroundColor: '#EF4444' }]} />
                      <Text style={styles.legendText}>Fat: {totalFat.toFixed(1)}g</Text>
                    </View>
                  </View>
                </View>
              </FadeInUp>

              {/* Titlu secțiune alimente */}
              <FadeInUp delay={250}>
                <Text style={styles.sectionTitle}>Alimente Detectate</Text>
              </FadeInUp>

              {/* Listarea cardurilor cu alimente */}
              {items.map((item, index) => (
                <FadeInUp key={index} delay={350 + index * 150}>
                  <View style={styles.foodCard}>
                    <View style={styles.foodHeader}>
                      <Text style={styles.foodName}>{item.food_name}</Text>
                      <Text style={styles.foodCalories}>{item.calories} kcal</Text>
                    </View>
                    <View style={styles.macroRow}>
                      <Text style={styles.macroText}>🔵 Prot: {item.protein_g}g</Text>
                      <Text style={styles.macroText}>🟡 Carb: {item.carbs_g}g</Text>
                      <Text style={styles.macroText}>🔴 Fat: {item.fat_g}g</Text>
                    </View>
                  </View>
                </FadeInUp>
              ))}

            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { padding: 20, alignItems: 'center' },
  title: { fontSize: 24, fontWeight: 'bold', marginVertical: 15, color: '#111827' },
  buttonRow: { flexDirection: 'row', width: '100%', marginBottom: 15 },
  btnFlex: { flex: 1 },
  imagePreview: { width: '100%', height: 220, borderRadius: 12, marginBottom: 20 },
  loadingBox: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 20,
    alignItems: 'center',
    marginVertical: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  loaderCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  loadingTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  loadingSubtext: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },
  resultsContainer: { width: '100%' },
  chartCard: { backgroundColor: '#FFF', padding: 20, borderRadius: 16, alignItems: 'center', marginBottom: 20, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
  cardTitle: { fontSize: 16, fontWeight: '600', marginBottom: 15, color: '#374151' },
  chartWrapper: { marginVertical: 10, alignItems: 'center' },
  legendRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', marginTop: 15 },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 5 },
  legendText: { fontSize: 12, color: '#4B5563', fontWeight: '500' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#111827' },
  foodCard: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 10, elevation: 1, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 3 },
  foodHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  foodName: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', textTransform: 'capitalize' },
  foodCalories: { fontSize: 15, fontWeight: '700', color: '#10B981' },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  macroText: { fontSize: 13, color: '#6B7280' },
});