import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Home, PlusSquare, User, Settings } from 'lucide-react-native';
import { COLORS } from './src/constants/theme';
import { auth, db } from './src/config/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

// Screens
import HomeScreen from './src/screens/HomeScreen';
import UploadScreen from './src/screens/UploadScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import OnboardingSurvey from './src/screens/OnboardingSurvey';
import AnalysisResultScreen from './src/screens/AnalysisResultScreen';
import LoginScreen from './src/screens/LoginScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const CustomTabButton = ({ children, onPress }) => (
  <TouchableOpacity
    style={styles.plusButton}
    onPress={onPress}
    activeOpacity={0.8}
  >
    <View style={styles.plusInner}>
      {children}
    </View>
  </TouchableOpacity>
);

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          let icon;
          if (route.name === '홈') icon = <Home size={size} color={color} />;
          else if (route.name === '내 정보') icon = <User size={size} color={color} />;
          else if (route.name === '업로드') icon = <PlusSquare size={32} color="#FFF" />;
          return icon;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: false,
        headerShown: false,
      })}
    >
      <Tab.Screen name="홈" component={HomeScreen} />
      <Tab.Screen 
        name="업로드" 
        component={UploadScreen}
        options={{
          tabBarButton: (props) => (
            <CustomTabButton {...props}>
              <PlusSquare size={32} color="#FFF" />
            </CustomTabButton>
          ),
        }}
      />
      <Tab.Screen name="내 정보" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasDoneOnboarding, setHasDoneOnboarding] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (usr) => {
      setUser(usr);
      if (usr) {
        try {
          const docRef = doc(db, 'users', usr.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists() && docSnap.data().onboardingComplete) {
            setHasDoneOnboarding(true);
          } else {
            setHasDoneOnboarding(false);
          }
        } catch (error) {
          console.error("Onboarding status check error:", error);
          setHasDoneOnboarding(false);
        }
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) return null;

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : !hasDoneOnboarding ? (
          <Stack.Screen name="Onboarding">
            {(props) => <OnboardingSurvey {...props} onFinish={() => setHasDoneOnboarding(true)} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="AnalysisResult" component={AnalysisResultScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 70,
    backgroundColor: '#FFF',
    borderTopWidth: 0,
    elevation: 20,
    paddingBottom: 20,
    paddingTop: 10,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  plusButton: {
    top: -24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  plusInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
