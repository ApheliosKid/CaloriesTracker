import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator, TouchableOpacity, Alert, Platform} from 'react-native';
import { SafeAreaView} from 'react-native-safe-area-context';

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL 
  ? process.env.EXPO_PUBLIC_API_URL.replace(/\/analyze-photo$/, '') 
  : 'https://caloriestracker-2ise.onrender.com';

  interface CatalogItem{
    id: number;
    food_name: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  }

  export default function CatalogScreen() {
    const [catalog, setCatalog] = useState<CatalogItem[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchCatalog = async () => {
        try{
            setLoading(true);
            const res = await fetch(`${BACKEND_URL}/catalog`);
            if (res.ok){
                const data = await res.json();
                setCatalog(data);
            }
        } catch (err){
            console.error('Eroare la incarcare catalog:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCatalog();
    }, []);

    const deleteSingleItem = async (id: number, name: string) => {
      const executeDelete = async () => {
      try{
        const res = await fetch(`${BACKEND_URL}/catalog/${id}`, { method: 'DELETE' });
        if (res.ok){
          setCatalog(prev => prev.filter(item => item.id !== id));
        } else {
          Alert.alert('Eroare', 'Nu s-a putut șterge elementul.');
        }
      } catch (e) {
        Alert.alert('Eroare', 'Conexiune eșuată.');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(`Ștergi "${name}" din arhivă?`)) {
        executeDelete();
      }
    } else {
      Alert.alert(
        'Confirmare Ștergere',
        `Ești sigur că vrei să ștergi "${name}"?`,
        [
          { text: 'Anulează', style: 'cancel' },
          { text: 'Șterge', style: 'destructive', onPress: executeDelete },
        ]
      );
    }
  };

    const handleClearAll = () => {
    if (catalog.length === 0) return;

    const executeClear = async () => {
      try {
        const res = await fetch(`${BACKEND_URL}/catalog`, { method: 'DELETE' });
        if (res.ok) {
          setCatalog([]);
        } else {
          Alert.alert('Eroare', 'Nu s-a putut goli arhiva.');
        }
      } catch (e) {
        Alert.alert('Eroare', 'Nu s-a putut conecta la server.');
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm('Ești sigur că vrei să ștergi TOATE scanările din arhivă?')) {
        executeClear();
      }
    } else {
      Alert.alert(
        'Golește Arhiva',
        'Ești sigur că vrei să ștergi TOATE scanările din arhivă?',
        [
          { text: 'Anulează', style: 'cancel' },
          { text: 'Șterge Tot', style: 'destructive', onPress: executeClear },
        ]
      );
    }
  };

return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={styles.title}>Arhivă Scanări 🔍</Text>
        {catalog.length > 0 && (
          <TouchableOpacity style={styles.clearBtn} onPress={handleClearAll}>
            <Text style={styles.clearBtnText}>Golește tot</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={catalog}
          keyExtractor={(item) => item.id.toString()}
          onRefresh={fetchCatalog}
          refreshing={loading}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.name}>{item.food_name}</Text>
                <View style={styles.rightHeader}>
                  <Text style={styles.calories}>{item.calories} kcal</Text>
                  <TouchableOpacity 
                    onPress={() => deleteSingleItem(item.id, item.food_name)}
                    style={styles.deleteIconBtn}
                  >
                    <Text style={{ fontSize: 16 }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.macros}>
                Prot: {item.protein_g}g | Carb: {item.carbs_g}g | Fat: {item.fat_g}g
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Nu ai nicio scanare înregistrată în arhivă.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB', padding: 20 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#111827' },
  clearBtn: { backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  clearBtnText: { color: '#EF4444', fontWeight: 'bold', fontSize: 12 },
  card: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 10, elevation: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  rightHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', textTransform: 'capitalize', flex: 1 },
  calories: { fontSize: 15, fontWeight: '700', color: '#10B981' },
  deleteIconBtn: { padding: 4 },
  macros: { fontSize: 13, color: '#6B7280' },
  empty: { textAlign: 'center', color: '#9CA3AF', marginTop: 30 },
});