import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, Button, Image, ActivityIndicator, ScrollView, Alert, Animated, TouchableOpacity } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { PieChart } from 'react-native-gifted-charts'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL 
  ? process.env.EXPO_PUBLIC_API_URL.replace(/\/analyze-photo$/, '') 
  : 'https://caloriestracker-2ise.onrender.com';


interface NutritionItem{
  catalog_id?: number;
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
export default function JournalScreen() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  //const [result, setResult] = useState<any>(null);
  const [items, setItems] = useState<NutritionItem[]>([]);
  const [dailyLogs, setDailyLogs] = useState<NutritionItem[]>([]);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const fetchTodayHistory = async () => {
    try{
      const res = await fetch(`${BACKEND_URL}/history/${today}`)
      if (res.ok){
        const data = await res.json();
        setDailyLogs(data);
      }
    } catch (e) {
      console.log('Eroare la incarcarea istoricului', e);
    }
  };

  useEffect(() => {
    fetchTodayHistory();
  }, []);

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

      const response = await fetch(`${BACKEND_URL}/analyze-photo`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (!response.ok){
        Alert.alert('Scanare Nereușită', data.detail || 'Nu s-a putut analiza imaginea.');
        setImageUri(null);
        return;
      }
      if (Array.isArray(data)) {
        setItems(data);
      } else if (data && typeof data === 'object') {
        setItems([data]);
      }
    } catch (error) {
      alert('Eroare la conectare cu serverul!');
      setImageUri(null);
    } finally {
      setLoading(false);
    }
  };
  
  const pickImage = async () => {
    let pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.5,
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
      quality: 0.5,
    });

    if(!cameraResult.canceled){
      uploadImage(cameraResult.assets[0].uri);
    }
  };

  const saveToJournal = async (item: NutritionItem) => {
    setSaving(true);
    try {
      const response = await fetch(`${BACKEND_URL}/add-to-log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json'},
        body: JSON.stringify({
          catalog_id: item.catalog_id,
          food_name: item.food_name,
          calories: item.calories,
          protein_g: item.protein_g,
          carbs_g: item.carbs_g,
          fat_g: item.fat_g,
          log_date: today,
        }),
      });

      if (response.ok){
        Alert.alert('Succes', 'Masa a fost adaugata in jurnal!');
        setItems([]);
        setImageUri(null);
        fetchTodayHistory();
      }
    } catch (e) {
      Alert.alert('Eroare', 'Nu s-a putut salva masa.')
    } finally {
      setSaving(false);
    };
  }

  const totalCalories = dailyLogs.reduce((sum, i) => sum + (i.calories || 0), 0);
  const totalProtein = dailyLogs.reduce((sum, i) => sum + (i.protein_g || 0), 0);
  const totalCarbs = dailyLogs.reduce((sum, i) => sum + (i.carbs_g || 0), 0);
  const totalFat = dailyLogs.reduce((sum, i) => sum + (i.fat_g || 0), 0);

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

          {loading && (
            <FadeInUp delay={100} style={styles.loadingBox}>
              <View style={styles.loaderCircle}>
                <ActivityIndicator size="large" color="#3B82F6" />
              </View>
              <Text style={styles.loadingTitle}>Analizăm farfuria...</Text>
            </FadeInUp>
          )}

          {/* REZULTATE SCANARE curentă */}
          {items.length > 0 && !loading && (
            <View style={styles.resultsContainer}>
              <Text style={styles.sectionTitle}>Rezultat Scanare</Text>
              {items.map((item, index) => (
                <FadeInUp key={index} delay={100}>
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

                    <View style={styles.actionButtons}>
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.saveBtn]}
                        onPress={() => saveToJournal(item)}
                        disabled={saving}
                      >
                        <Text style={styles.btnText}>➕ Adaugă în Jurnal</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, styles.discardBtn]}
                        onPress={() => {
                          setItems([]);
                          setImageUri(null);
                        }}
                      >
                        <Text style={styles.btnText}>Doar am verificat</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </FadeInUp>
              ))}
            </View>
          )}

          {/* JURNALUL ZILEI */}
          <View style={[styles.resultsContainer, { marginTop: 25 }]}>
            <Text style={styles.sectionTitle}>Jurnalul de Azi ({today})</Text>

            <View style={styles.chartCard}>
              <View style={styles.chartWrapper}>
                <PieChart
                  data={pieData.length > 0 ? pieData : [{ value: 1, color: '#E5E7EB' }]}
                  donut
                  radius={65}
                  innerRadius={48}
                  innerCircleColor={'#ffffff'}
                  centerLabelComponent={() => (
                    <View style={{ alignItems: 'center' }}>
                      <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#111827' }}>
                        {totalCalories}
                      </Text>
                      <Text style={{ fontSize: 11, color: '#6B7280' }}>kcal azi</Text>
                    </View>
                  )}
                />
              </View>
            </View>

            {dailyLogs.length === 0 ? (
              <Text style={styles.emptyText}>Nu ai înregistrat nicio masă astăzi.</Text>
            ) : (
              dailyLogs.map((item, idx) => (
                <View key={idx} style={styles.logCard}>
                  <Text style={styles.logName}>{item.food_name}</Text>
                  <Text style={styles.logCal}>{item.calories} kcal</Text>
                </View>
              ))
            )}
          </View>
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
  imagePreview: { width: '100%', height: 200, borderRadius: 12, marginBottom: 15 },
  loadingBox: { width: '100%', backgroundColor: '#FFF', padding: 20, borderRadius: 16, alignItems: 'center', marginVertical: 15 },
  loaderCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  loadingTitle: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
  resultsContainer: { width: '100%' },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 12, color: '#111827' },
  foodCard: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 2 },
  foodHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  foodName: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', textTransform: 'capitalize' },
  foodCalories: { fontSize: 15, fontWeight: '700', color: '#10B981' },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  macroText: { fontSize: 13, color: '#6B7280' },
  actionButtons: { flexDirection: 'row', gap: 10 },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  saveBtn: { backgroundColor: '#10B981' },
  discardBtn: { backgroundColor: '#6B7280' },
  btnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  chartCard: { backgroundColor: '#FFF', padding: 15, borderRadius: 16, alignItems: 'center', marginBottom: 15 },
  chartWrapper: { alignItems: 'center' },
  emptyText: { textAlign: 'center', color: '#9CA3AF', marginVertical: 15 },
  logCard: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  logName: { fontWeight: '600', color: '#374151', textTransform: 'capitalize' },
  logCal: { fontWeight: 'bold', color: '#10B981' },
});