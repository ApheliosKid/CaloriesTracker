import React, { useState } from 'react';
import { StyleSheet, Text, View, Button, Image, ActivityIndicator, ScrollView, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL;

export default function App() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const uploadImage = async (uri: string) => {
    setImageUri(uri);
    setLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append('file', {
      uri: uri,
      name: 'photo.jpg',
      type: 'image/jpeg',
    } as any);

    try {
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();
      setResult(data);
    }catch (error) {
      alert('Eroare la conectare cu serverul!');
    }finally{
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Calories Tracker AI</Text>
      
      <View style={styles.buttonGroup}>
        <Button title="📸 Fă o poză" onPress={takePhoto} />
        <View style={{ height: 10 }} />
        <Button title="🖼️ Alege din galerie" color="#555" onPress={pickImage} />
      </View>

      {imageUri && <Image source={{ uri: imageUri }} style={styles.image} />}

      {loading && <ActivityIndicator size="large" color="#0000ff" style={{ marginTop: 20 }} />}

      {result && (
        <View style={styles.resultBox}>
          <Text style={styles.resultText}>Rezultat AI:</Text>
          <Text>{JSON.stringify(result, null, 2)}</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 20 },
  buttonGroup: { width: '100%', marginBottom: 10 },
  image: { width: 250, height: 250, borderRadius: 10, marginVertical: 20 },
  resultBox: { marginTop: 20, padding: 15, backgroundColor: '#f0f0f0', borderRadius: 8, width: '100%' },
  resultText: { fontWeight: 'bold', marginBottom: 10 }
});