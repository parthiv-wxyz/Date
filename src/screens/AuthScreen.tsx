import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator
} from "react-native";
import { palette } from "../constants/palette";
import { hasSupabaseConfig, supabase } from "../lib/supabase";
import { checkCredentials } from "../lib/datingApi";

type AuthScreenProps = {
  onSignInSuccess: (email: string, phoneNumber: string, dob: string, isDemo: boolean) => void;
};

export default function AuthScreen({ onSignInSuccess }: AuthScreenProps) {
  const [email, setEmail] = useState("aarav@gmail.com");
  const [phoneNumber, setPhoneNumber] = useState("9876543210");
  
  // DOB States (Default preset to 2004 for 22 years old)
  const [dobDay, setDobDay] = useState("25");
  const [dobMonth, setDobMonth] = useState("10");
  const [dobYear, setDobYear] = useState("2004");

  const [otpCode, setOtpCode] = useState("");
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [isSendingLink, setIsSendingLink] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  async function handleSendOtp() {
    const cleanEmail = email.trim();
    const cleanPhone = phoneNumber.trim().replace(/\D/g, "");
    
    const day = Number(dobDay);
    const month = Number(dobMonth);
    const year = Number(dobYear);

    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    if (cleanPhone.length < 10) {
      Alert.alert("Invalid Phone Number", "Please enter a valid 10-digit phone number.");
      return;
    }

    // DOB Validation
    if (isNaN(day) || isNaN(month) || isNaN(year) || day < 1 || day > 31 || month < 1 || month > 12 || year < 1920 || year > new Date().getFullYear()) {
      Alert.alert("Invalid Birth Date", "Please enter a valid Day, Month, and Year.");
      return;
    }

    // Age Calculation
    const today = new Date();
    const birthDate = new Date(year, month - 1, day);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 18) {
      Alert.alert("Registration Restricted", "You must be 18 years or older to register on Spark.");
      return;
    }

    setIsSendingLink(true);

    try {
      // Validate credentials uniqueness cross-fields before sending OTP
      const validation = await checkCredentials(cleanEmail, cleanPhone);
      if (!validation.available) {
        Alert.alert("Account Conflict", validation.error || "This account already exists with different credentials.");
        setIsSendingLink(false);
        return;
      }

      if (hasSupabaseConfig && supabase) {
        const { error } = await supabase.auth.signInWithOtp({ email: cleanEmail });
        if (error) throw error;
        Alert.alert("OTP Sent", "Check your email for the 6-digit verification code.");
      } else {
        // Mock sending OTP in demo mode
        Alert.alert("Demo Mode", "A mock 6-digit OTP has been sent. Use '123456' to verify.");
      }
      setAwaitingOtp(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to start the login flow.";
      Alert.alert("Login failed", message);
    } finally {
      setIsSendingLink(false);
    }
  }

  async function handleVerifyOtp() {
    if (otpCode.length < 6) {
      Alert.alert("Invalid Code", "Please enter a valid 6-digit code.");
      return;
    }

    setIsVerifyingOtp(true);

    try {
      const cleanEmail = email.trim();
      const cleanPhone = phoneNumber.trim().replace(/\D/g, "");
      
      const day = Number(dobDay);
      const month = Number(dobMonth);
      const year = Number(dobYear);
      // Format DOB as YYYY-MM-DD
      const formattedMonth = month < 10 ? `0${month}` : `${month}`;
      const formattedDay = day < 10 ? `0${day}` : `${day}`;
      const dobString = `${year}-${formattedMonth}-${formattedDay}`;

      if (hasSupabaseConfig && supabase) {
        const { error, data } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: otpCode,
          type: "email"
        });
        if (error) throw error;
        
        if (data.session) {
          onSignInSuccess(cleanEmail, cleanPhone, dobString, false);
        }
      } else {
        // Mock verification in demo mode
        if (otpCode === "123456" || otpCode === "000000" || otpCode.length === 6) {
          onSignInSuccess(cleanEmail, cleanPhone, dobString, true);
        } else {
          throw new Error("Invalid verification code. Try '123456'.");
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Verification failed.";
      Alert.alert("Verification failed", message);
    } finally {
      setIsVerifyingOtp(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.authScreen} showsVerticalScrollIndicator={false}>
      <View style={styles.brandMark}>
        <Ionicons name="sparkles" size={30} color={palette.paper} />
      </View>
      <Text style={styles.logo}>Spark</Text>
      
      {!awaitingOtp ? (
        <>
          <Text style={styles.authTitle}>Meet people who fit your lifestyle.</Text>
          <Text style={styles.authCopy}>
            Verified profiles, interest-first matching, mutual likes before chat, safety reporting,
            and conversation prompts built for everyone.
          </Text>

          <View style={styles.authPanel}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="name@domain.com"
              style={styles.input}
              value={email}
            />

            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="phone-pad"
              onChangeText={setPhoneNumber}
              placeholder="e.g. 9876543210"
              style={styles.input}
              value={phoneNumber}
            />

            <Text style={styles.label}>Date of Birth (18+ Required)</Text>
            <View style={styles.dobContainer}>
              <TextInput
                keyboardType="number-pad"
                maxLength={2}
                onChangeText={setDobDay}
                placeholder="DD"
                style={[styles.input, styles.dobInput]}
                value={dobDay}
              />
              <TextInput
                keyboardType="number-pad"
                maxLength={2}
                onChangeText={setDobMonth}
                placeholder="MM"
                style={[styles.input, styles.dobInput]}
                value={dobMonth}
              />
              <TextInput
                keyboardType="number-pad"
                maxLength={4}
                onChangeText={setDobYear}
                placeholder="YYYY"
                style={[styles.input, styles.dobInputYear]}
                value={dobYear}
              />
            </View>

            <Pressable
              disabled={isSendingLink}
              onPress={handleSendOtp}
              style={[styles.primaryButton, isSendingLink && styles.buttonDisabled]}
            >
              {isSendingLink ? (
                <ActivityIndicator color={palette.paper} />
              ) : (
                <>
                  <Ionicons name="mail-open" size={20} color={palette.paper} />
                  <Text style={styles.primaryButtonText}>Send secure login link</Text>
                </>
              )}
            </Pressable>
            <Text style={styles.finePrint}>
              {hasSupabaseConfig
                ? "Supabase OTP verified login with age validation is active."
                : "Demo mode. Aarav's mock account is aarav@gmail.com & 9876543210 (born Oct 25, 2004)."}
            </Text>
          </View>
        </>
      ) : (
        <>
          <Pressable onPress={() => setAwaitingOtp(false)} style={styles.backButton}>
            <Ionicons name="arrow-back" size={16} color={palette.muted} />
            <Text style={styles.backButtonText}>Back to Signup</Text>
          </Pressable>
          
          <Text style={styles.authTitle}>Enter Verification Code</Text>
          <Text style={styles.authCopy}>
            We sent a 6-digit verification code to {email}. Enter the code below to sign in.
          </Text>

          <View style={styles.authPanel}>
            <Text style={styles.label}>6-Digit OTP Code</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="number-pad"
              maxLength={6}
              onChangeText={setOtpCode}
              placeholder="123456"
              style={styles.inputOtp}
              value={otpCode}
            />
            <Pressable
              disabled={isVerifyingOtp}
              onPress={handleVerifyOtp}
              style={[styles.primaryButton, isVerifyingOtp && styles.buttonDisabled]}
            >
              {isVerifyingOtp ? (
                <ActivityIndicator color={palette.paper} />
              ) : (
                <>
                  <Ionicons name="key" size={20} color={palette.paper} />
                  <Text style={styles.primaryButtonText}>Verify & Sign In</Text>
                </>
              )}
            </Pressable>
            
            <Pressable 
              style={styles.resendContainer} 
              onPress={handleSendOtp}
              disabled={isSendingLink}
            >
              <Text style={styles.resendText}>Didn't get the code? Resend email</Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  authScreen: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: palette.paper
  },
  brandMark: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: palette.coral,
    borderRadius: 18,
    height: 58,
    justifyContent: "center",
    marginBottom: 18,
    width: 58
  },
  logo: {
    color: palette.ink,
    fontSize: 20,
    fontWeight: "800"
  },
  authTitle: {
    color: palette.ink,
    fontSize: 34,
    fontWeight: "900",
    lineHeight: 40,
    marginTop: 28
  },
  authCopy: {
    color: palette.muted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 14
  },
  authPanel: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 32,
    padding: 16
  },
  label: {
    color: palette.ink,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 8,
    marginTop: 14
  },
  input: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 14,
    marginBottom: 8
  },
  dobContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8
  },
  dobInput: {
    flex: 1,
    textAlign: "center",
    paddingHorizontal: 0
  },
  dobInputYear: {
    flex: 2,
    textAlign: "center",
    paddingHorizontal: 0
  },
  inputOtp: {
    backgroundColor: "#ffffff",
    borderColor: palette.line,
    borderRadius: 8,
    borderWidth: 1,
    color: palette.ink,
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: 8,
    minHeight: 56,
    paddingHorizontal: 14,
    textAlign: "center"
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: palette.ink,
    borderRadius: 8,
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    marginTop: 16,
    minHeight: 52
  },
  primaryButtonText: {
    color: palette.paper,
    fontSize: 15,
    fontWeight: "800"
  },
  buttonDisabled: {
    opacity: 0.6
  },
  finePrint: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 20
  },
  backButtonText: {
    color: palette.muted,
    fontSize: 14,
    fontWeight: "700"
  },
  resendContainer: {
    marginTop: 16,
    alignItems: "center"
  },
  resendText: {
    color: palette.teal,
    fontSize: 14,
    fontWeight: "700"
  }
});
