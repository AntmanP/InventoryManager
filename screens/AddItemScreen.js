import React, { useState, useEffect, useRef } from "react";
import { View, TextInput, TouchableOpacity, Image, StyleSheet, Alert, Text, Modal, ActivityIndicator } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { CameraView, Camera } from 'expo-camera';
import { addItem } from "../api/api";

export default function AddItemScreen({ navigation }) {
  const [form, setForm] = useState({ name: "", quantity: "", image: null });
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [lookingUpProduct, setLookingUpProduct] = useState(false);
  
  // Add refs to prevent multiple scans
  const isProcessing = useRef(false);
  const lastScannedBarcode = useRef(null);

  useEffect(() => {
    const getCameraPermissions = async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    };

    if (showScanner) {
      getCameraPermissions();
      // Reset scan state when opening scanner
      isProcessing.current = false;
      lastScannedBarcode.current = null;
    }
  }, [showScanner]);

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Sorry, we need camera roll permissions to pick images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.5,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setForm({ ...form, image: result.assets[0].uri });
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const removeImage = () => {
    setForm({ ...form, image: null });
  };

  // Function to lookup product name from barcode
  const lookupProduct = async (barcode) => {
    try {
      console.log('Looking up barcode:', barcode);
      
      // Try Open Food Facts API (great for food products)
      try {
        const openfoodfactsResponse = await fetch(
          `https://world.openfoodfacts.org/api/v0/product/${barcode}.json`
        );
        const openfoodfactsData = await openfoodfactsResponse.json();
        
        if (openfoodfactsData.status === 1 && openfoodfactsData.product) {
          const productName = openfoodfactsData.product.product_name || 
                             openfoodfactsData.product.product_name_en ||
                             openfoodfactsData.product.generic_name;
          
          if (productName) {
            console.log('Found product in Open Food Facts:', productName);
            return {
              name: productName,
              source: 'Open Food Facts'
            };
          }
        }
      } catch (error) {
        console.log('Open Food Facts lookup failed:', error.message);
      }

      // Try UPC Item Database API (general products)
      try {
        const upcResponse = await fetch(
          `https://api.upcitemdb.com/prod/trial/lookup?upc=${barcode}`
        );
        const upcData = await upcResponse.json();
        
        if (upcData.code === 'OK' && upcData.items && upcData.items.length > 0) {
          const productName = upcData.items[0].title || upcData.items[0].brand;
          if (productName) {
            console.log('Found product in UPC Item DB:', productName);
            return {
              name: productName,
              source: 'UPC Item Database'
            };
          }
        }
      } catch (error) {
        console.log('UPC Item DB lookup failed:', error.message);
      }

      // If no product found in any database
      return null;

    } catch (error) {
      console.error('Error during product lookup:', error);
      return null;
    }
  };

  const handleBarCodeScanned = async ({ type, data }) => {
    // Prevent multiple scans of the same barcode or if already processing
    if (isProcessing.current || scanned || lastScannedBarcode.current === data) {
      console.log('Ignoring duplicate scan or already processing');
      return;
    }

    // Mark as processing and store the barcode
    isProcessing.current = true;
    lastScannedBarcode.current = data;
    setScanned(true);
    setShowScanner(false);
    setLookingUpProduct(true);

    console.log('Processing new barcode scan:', data);

    try {
      // Look up product name
      const productInfo = await lookupProduct(data);
      
      if (productInfo) {
        // Product found - use the actual name
        setForm({ ...form, name: productInfo.name });
        console.log(`✅ Product found: ${productInfo.name} (from ${productInfo.source})`);
      } else {
        // Product not found - use barcode as fallback
        setForm({ ...form, name: data });
        console.log(`❌ Product not found, using barcode: ${data}`);
      }
    } catch (error) {
      console.error('Error in handleBarCodeScanned:', error);
      // Fallback to barcode number if there's an error
      setForm({ ...form, name: data });
    } finally {
      setLookingUpProduct(false);
      resetScanState();
    }
  };

  const resetScanState = () => {
    setScanned(false);
    isProcessing.current = false;
    lastScannedBarcode.current = null;
  };

  const openBarcodeScanner = () => {
    resetScanState();
    setShowScanner(true);
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      
      if (!form.name || !form.quantity) {
        Alert.alert("Error", "Please fill in name and quantity");
        return;
      }
      
      console.log("Submitting form:", form);
      await addItem({ ...form, quantity: parseInt(form.quantity) });
      Alert.alert("Success", "Item added successfully!");
      navigation.goBack();
    } catch (error) {
      console.error("Error adding item:", error);
      Alert.alert("Error", `Failed to add item: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Add New Item</Text>
      
      <View style={styles.nameContainer}>
        <TextInput 
          placeholder="Item name *" 
          style={[styles.nameInput, lookingUpProduct && styles.inputDisabled]} 
          value={form.name}
          onChangeText={(t) => setForm({ ...form, name: t })}
          placeholderTextColor="#888"
          editable={!lookingUpProduct}
        />
        <TouchableOpacity 
          style={[styles.scanButton, lookingUpProduct && styles.scanButtonDisabled]} 
          onPress={openBarcodeScanner}
          disabled={lookingUpProduct}
        >
          {lookingUpProduct ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.scanButtonText}>📷</Text>
          )}
        </TouchableOpacity>
      </View>
      
      {lookingUpProduct && (
        <View style={styles.lookupContainer}>
          <ActivityIndicator size="small" color="#007AFF" />
          <Text style={styles.lookupText}>🔍 Looking up product...</Text>
        </View>
      )}
      
      <TextInput 
        placeholder="Quantity *" 
        keyboardType="numeric" 
        style={styles.input} 
        onChangeText={(t) => setForm({ ...form, quantity: t })}
        placeholderTextColor="#888"
      />

      <Text style={styles.optionalLabel}>Optional Image:</Text>
      
      {form.image && <Image source={{ uri: form.image }} style={styles.preview} />}
      
      {!form.image ? (
        <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
          <Text style={styles.buttonText}>📷 Add Image</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.removeImageButton} onPress={removeImage}>
          <Text style={styles.removeImageText}>❌ Remove Image</Text>
        </TouchableOpacity>
      )}
      
      <TouchableOpacity 
        style={[styles.submitButton, loading && styles.disabledButton]} 
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.submitText}>
          {loading ? "Adding..." : "✓ Add Item"}
        </Text>
      </TouchableOpacity>

      {/* Barcode Scanner Modal */}
      <Modal visible={showScanner} animationType="slide">
        <View style={styles.scannerContainer}>
          {hasPermission === null && (
            <View style={styles.permissionContainer}>
              <Text style={styles.permissionText}>Requesting camera permission...</Text>
            </View>
          )}
          {hasPermission === false && (
            <View style={styles.permissionContainer}>
              <Text style={styles.permissionText}>Camera access denied</Text>
              <TouchableOpacity 
                style={styles.cancelScanButton}
                onPress={() => {
                  setShowScanner(false);
                  resetScanState();
                }}
              >
                <Text style={styles.cancelScanText}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
          {hasPermission && (
            <>
              <CameraView
                style={StyleSheet.absoluteFillObject}
                facing="back"
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                barcodeScannerSettings={{
                  barcodeTypes: ["qr", "pdf417", "ean13", "ean8", "code128", "code39", "code93", "codabar", "upc_a", "upc_e"],
                }}
              />
              <View style={styles.scannerOverlay}>
                <Text style={styles.scannerInstructions}>Point camera at barcode</Text>
                <Text style={styles.scannerSubtext}>Supports UPC, EAN, Code 128, and QR codes</Text>
                <TouchableOpacity 
                  style={styles.cancelScanButton}
                  onPress={() => {
                    setShowScanner(false);
                    resetScanState();
                  }}
                >
                  <Text style={styles.cancelScanText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20, 
    backgroundColor: "#f5f5f5" 
  },
  header: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  input: { 
    borderWidth: 2, 
    borderColor: "#ddd", 
    padding: 15, 
    borderRadius: 12, 
    marginBottom: 20,
    backgroundColor: "#fff",
    fontSize: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  nameContainer: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  nameInput: {
    flex: 1,
    borderWidth: 2, 
    borderColor: "#ddd", 
    padding: 15, 
    borderRadius: 12, 
    backgroundColor: "#fff",
    fontSize: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginRight: 10,
  },
  inputDisabled: {
    backgroundColor: "#f0f0f0",
    borderColor: "#ccc",
  },
  scanButton: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    width: 55,
  },
  scanButtonDisabled: {
    backgroundColor: "#ccc",
  },
  scanButtonText: {
    fontSize: 20,
  },
  lookupContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    padding: 10,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 8,
  },
  lookupText: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "500",
    marginLeft: 8,
  },
  scannerContainer: {
    flex: 1,
  },
  scannerOverlay: {
    position: 'absolute',
    top: 60,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 1,
  },
  scannerInstructions: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    textAlign: 'center',
  },
  scannerSubtext: {
    color: 'white',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.7)',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    textAlign: 'center',
  },
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  permissionText: {
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  cancelScanButton: {
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 15,
    borderRadius: 12,
  },
  cancelScanText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  optionalLabel: {
    fontSize: 16,
    color: "#666",
    marginBottom: 15,
    fontStyle: "italic",
  },
  preview: { 
    width: 150, 
    height: 150, 
    marginBottom: 15, 
    borderRadius: 12,
    alignSelf: "center",
  },
  addImageButton: {
    backgroundColor: "#6c757d",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  removeImageButton: {
    backgroundColor: "#dc3545",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#dc3545",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  removeImageText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  submitButton: {
    backgroundColor: "#28a745",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#28a745",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  submitText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 20,
  },
});