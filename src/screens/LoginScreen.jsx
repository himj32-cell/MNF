import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Image, ActivityIndicator, Platform } from 'react-native';
import { COLORS, SPACING, RADIUS, SHADOW } from '../constants/theme';
import { auth } from '../config/firebase';
import { signInAnonymously, GoogleAuthProvider, signInWithPopup, OAuthProvider } from 'firebase/auth';
import { PawPrint } from 'lucide-react-native';

export default function LoginScreen() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAnonymousLogin = async () => {
        setLoading(true);
        setError('');
        try {
            await signInAnonymously(auth);
        } catch (err) {
            console.error(err);
            setError('로그인 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError('');
        try {
            const provider = new GoogleAuthProvider();
            // On web, use popup. On native, this would need different handling but user is testing on web.
            if (Platform.OS === 'web') {
                await signInWithPopup(auth, provider);
            } else {
                setError('모바일 앱에서는 곧 지원 예정입니다.');
            }
        } catch (err) {
            console.error(err);
            setError('Google 로그인 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleAppleLogin = async () => {
        setLoading(true);
        setError('');
        try {
            const provider = new OAuthProvider('apple.com');
            if (Platform.OS === 'web') {
                await signInWithPopup(auth, provider);
            } else {
                setError('모바일 앱에서는 곧 지원 예정입니다.');
            }
        } catch (err) {
            console.error(err);
            setError('Apple 로그인 중 오류가 발생했습니다.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={styles.logoContainer}>
                    <PawPrint size={80} color={COLORS.primary} strokeWidth={1.5} />
                    <Text style={styles.logoText}>우다다</Text>
                    <Text style={styles.tagline}>우리 아이의 속마음을 들어보세요</Text>
                </View>

                <View style={styles.buttonContainer}>
                    <TouchableOpacity 
                        style={[styles.loginButton, styles.googleButton]} 
                        onPress={handleGoogleLogin}
                        disabled={loading}
                    >
                        <Text style={styles.googleButtonText}>Google로 시작하기</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.loginButton, styles.appleButton]} 
                        onPress={handleAppleLogin}
                        disabled={loading}
                    >
                        <Text style={styles.appleButtonText}>Apple로 시작하기</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                        style={[styles.loginButton, styles.anonButton]} 
                        onPress={handleAnonymousLogin}
                        disabled={loading}
                    >
                        <Text style={styles.anonButtonText}>게스트로 시작하기</Text>
                    </TouchableOpacity>
                </View>

                {loading && <ActivityIndicator size="large" color={COLORS.primary} style={styles.loader} />}
                {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.white,
    },
    content: {
        flex: 1,
        padding: SPACING.xl,
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 60,
    },
    logoText: {
        fontSize: 48,
        fontWeight: '900',
        color: COLORS.primary,
        marginTop: SPACING.m,
    },
    tagline: {
        fontSize: 16,
        color: COLORS.textSecondary,
        marginTop: SPACING.s,
    },
    buttonContainer: {
        width: '100%',
        gap: SPACING.m,
    },
    loginButton: {
        height: 56,
        borderRadius: RADIUS.m,
        justifyContent: 'center',
        alignItems: 'center',
        ...SHADOW.soft,
    },
    googleButton: {
        backgroundColor: '#FFF',
        borderWidth: 1,
        borderColor: '#DDD',
    },
    googleButtonText: {
        color: '#444',
        fontWeight: 'bold',
        fontSize: 16,
    },
    appleButton: {
        backgroundColor: '#000',
    },
    appleButtonText: {
        color: '#FFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    anonButton: {
        backgroundColor: COLORS.background,
    },
    anonButtonText: {
        color: COLORS.textSecondary,
        fontWeight: 'bold',
        fontSize: 16,
    },
    loader: {
        marginTop: SPACING.xl,
    },
    errorText: {
        color: '#FF5252',
        marginTop: SPACING.m,
        textAlign: 'center',
    }
});
