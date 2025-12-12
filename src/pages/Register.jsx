import React, { useRef, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { 
  Eye, 
  EyeOff, 
  Mail, 
  Lock, 
  User,
  MessageCircle, 
  Sparkles,
  UserPlus,
  AlertCircle,
  CheckCircle
} from 'lucide-react'

const Register = () => {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [touched, setTouched] = useState({})
  const [step, setStep] = useState('form') // 'form' | 'verify'
  const [verificationCode, setVerificationCode] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  // Refs no longer needed when using shadcn Input OTP
  const otpRefs = useRef(Array.from({ length: 6 }, () => React.createRef()))

  useEffect(() => {
    if (step === 'verify') {
      // Focus handled by InputOTP component
    }
  }, [step])
  const [verificationEmail, setVerificationEmail] = useState('')
  const { register, verifyEmail } = useAuth()
  const navigate = useNavigate()

  const validateForm = () => {
    const newErrors = {}

    // Username validation - allows English, Arabic, numbers, and underscores
    if (!formData.username.trim()) {
      newErrors.username = t('validation.usernameRequired')
    } else if (formData.username.length < 3) {
      newErrors.username = t('validation.usernameMinLength')
    } else if (!/^[\u0600-\u06FFa-zA-Z0-9_]+$/.test(formData.username)) {
      newErrors.username = t('validation.usernameFormat')
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = t('validation.emailRequired')
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = t('validation.emailInvalid')
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = t('validation.passwordRequired')
    } else if (formData.password.length < 6) {
      newErrors.password = t('validation.passwordMinLength')
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = t('validation.passwordStrength')
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = t('validation.confirmPasswordRequired')
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t('validation.passwordsDontMatch')
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitError('')
    
    // Mark all fields as touched when submitting
    setTouched({
      username: true,
      email: true,
      password: true,
      confirmPassword: true
    })
    
    // Validate form before submission
    if (!validateForm()) {
      return
    }

    setLoading(true)
    try {
      const res = await register({
        username: formData.username,
        email: formData.email,
        password: formData.password
      })

      if (res?.status === 'pending_verification') {
        setVerificationEmail(res.email || formData.email)
        setStep('verify')
      } else if (res?.status === 'success') {
        // Fallback in case backend still returns success
        navigate('/chat')
      } else {
        setSubmitError(t('validation.unexpectedError'))
      }
    } catch (error) {
      setSubmitError(error.response?.data?.message || t('validation.registrationFailed'))
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData({
      ...formData,
      [name]: value
    })
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
    
    // Clear submit error when user makes any change
    if (submitError) {
      setSubmitError('')
    }
  }

  const handleBlur = (e) => {
    const { name } = e.target
    
    // Mark field as touched
    setTouched(prev => ({
      ...prev,
      [name]: true
    }))
  }

  const shouldShowError = (fieldName) => {
    return touched[fieldName] && errors[fieldName]
  }

  const getPasswordStrength = () => {
    if (!formData.password) return 0
    let strength = 0
    if (formData.password.length >= 6) strength += 1
    if (/(?=.*[a-z])/.test(formData.password)) strength += 1
    if (/(?=.*[A-Z])/.test(formData.password)) strength += 1
    if (/(?=.*\d)/.test(formData.password)) strength += 1
    return strength
  }

  const handleVerify = async (e) => {
    e.preventDefault()
    setSubmitError('')

    const concatenated = otp.join('').trim()
    if (concatenated.length !== 6 || /\D/.test(concatenated)) {
      setSubmitError(t('validation.enterVerificationCode'))
      return
    }

    setLoading(true)
    try {
      await verifyEmail(verificationEmail || formData.email, concatenated)
      navigate('/chat')
    } catch (error) {
      setSubmitError(error.response?.data?.message || t('validation.verificationFailed'))
    } finally {
      setLoading(false)
    }
  }

  const handleOtpChange = (index, value) => {
    if (!/^[0-9]?$/.test(value)) return
    const next = [...otp]
    next[index] = value
    setOtp(next)
    setVerificationCode(next.join(''))
  }

  const handleOtpKeyDown = () => {
    // Navigation handled by InputOTP component
  }

  const handleOtpPaste = (e) => {
    const text = e.clipboardData.getData('text')
    if (!/^\d{6}$/.test(text)) return
    const next = text.split('')
    setOtp(next)
    setVerificationCode(next.join(''))
  }

  const passwordStrength = getPasswordStrength()
  // Styling for OTP slots
  const otpSlotClass = `h-10 w-9 text-xl sm:h-10 sm:w-9 sm:text-xl md:h-10 md:w-9 md:text-lg lg:h-11 lg:w-10 lg:text-xl
    font-medium rounded-md border
    ${submitError ? 'border-destructive focus:ring-destructive/20' : 'border-border focus:ring-primary/20'}
    bg-background/80 shadow-sm focus:outline-none focus:ring-2 transition-all duration-200`

  if (step === 'verify') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Background and theme toggle reused */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse delay-500"></div>
        </div>

        <div className="absolute top-6 right-6 bg-card/80 backdrop-blur-sm p-3 rounded-xl shadow-lg border border-border/50 z-10">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md space-y-8 z-20">
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3 rtl:space-x-reverse">
              <div className="relative">
                <MessageCircle className="h-10 w-10 text-primary" />
                <Sparkles className="h-4 w-4 text-primary absolute -top-1 -right-1" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                {t('app.name')}
              </h1>
            </div>
            <p className="text-muted-foreground text-lg">
              {t('auth.verifyDesc')}
            </p>
          </div>

          <Card className="bg-card/80 backdrop-blur-sm border-border/50 shadow-2xl">
            <CardHeader className="space-y-1 pb-4">
              <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
                <Mail className="h-6 w-6" />
                {t('auth.checkEmail')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {submitError && (
                <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-center space-x-3 rtl:space-x-reverse">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
                  <p className="text-destructive text-sm">{submitError}</p>
                </div>
              )}

              <div className="space-y-2 text-sm text-muted-foreground">
                <p>{t('auth.codeSentTo')}</p>
                <p className="font-medium text-foreground break-all">{verificationEmail || formData.email}</p>
                <p className="text-xs">{t('auth.enterCode')}</p>
              </div>

              <form onSubmit={handleVerify} className="space-y-5">
                <div className="space-y-3">
                  <div className="flex justify-center" onPaste={handleOtpPaste}>
                    <InputOTP
                      maxLength={6}
                      autoFocus
                      aria-label="Verification code"
                      className="mx-auto w-full max-w-[340px] sm:max-w-[360px] md:max-w-[360px] lg:max-w-[400px]"
                      value={verificationCode}
                      onChange={(val) => {
                        const digits = String(val || '').replace(/\D/g, '').slice(0, 6)
                        const arr = digits.padEnd(6, ' ').split('').map((c) => (c.trim() === '' ? '' : c))
                        setVerificationCode(digits)
                        setOtp(arr)
                      }}
                      disabled={loading}
                    >
                      <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-2 md:gap-x-3">
                        <InputOTPGroup className="flex gap-2 sm:gap-2 md:gap-3">
                          <InputOTPSlot index={0} className={otpSlotClass} />
                          <InputOTPSlot index={1} className={otpSlotClass} />
                          <InputOTPSlot index={2} className={otpSlotClass} />
                        </InputOTPGroup>
                        <InputOTPSeparator className="hidden sm:inline-flex opacity-50 mx-1 sm:mx-2" />
                        <InputOTPGroup className="flex gap-2 sm:gap-2 md:gap-3">
                          <InputOTPSlot index={3} className={otpSlotClass} />
                          <InputOTPSlot index={4} className={otpSlotClass} />
                          <InputOTPSlot index={5} className={otpSlotClass} />
                        </InputOTPGroup>
                      </div>
                    </InputOTP>
                  </div>
                  <p className="text-xs text-muted-foreground text-center">{t('auth.codeExpires')}</p>
                </div>

                <Button
                  type="submit"
                  className="w-full py-6 text-base font-semibold"
                  disabled={loading}
                >
                  {loading ? t('auth.verifying') : t('auth.verifyEmail')}
                </Button>

                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="cursor-pointer w-full text-xs text-muted-foreground hover:text-foreground mt-2"
                >
                  {t('auth.backToEdit')}
                </button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 bg-card/80 backdrop-blur-sm p-3 rounded-xl shadow-lg border border-border/50 z-10">
        <ThemeToggle />
      </div>

      {/* Main Content */}
      <div className="w-full max-w-md space-y-8 z-20">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center space-x-3 rtl:space-x-reverse">
            <div className="relative">
              <MessageCircle className="h-10 w-10 text-primary" />
              <Sparkles className="h-4 w-4 text-primary absolute -top-1 -right-1" />
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              {t('app.name')}
            </h1>
          </div>
          <p className="text-muted-foreground text-lg">
            {t('auth.createAccountDesc')}
          </p>
        </div>

        {/* Register Card */}
        <Card className="bg-card/80 backdrop-blur-sm border-border/50 shadow-2xl transition-all duration-300 hover:shadow-primary/10 hover:shadow-xl">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
              <UserPlus className="h-6 w-6" />
              {t('auth.signUp')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Submit Error Message */}
            {submitError && (
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-center space-x-3 rtl:space-x-reverse animate-in fade-in duration-300">
                <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
                <p className="text-destructive text-sm">{submitError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Username Input */}
              <div className="space-y-2">
                <div className="relative">
                  <User className={`absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${
                    shouldShowError('username') ? 'text-destructive' : 'text-muted-foreground'
                  }`} />
                  <Input
                    name="username"
                    placeholder={t('auth.chooseUsername')}
                    value={formData.username}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    className={`ps-10 pe-4 py-6 transition-all duration-200 focus:ring-2 ${
                      shouldShowError('username') 
                        ? 'border-destructive bg-destructive/5 focus:ring-destructive/20' 
                        : 'border-border/70 bg-background/50 focus:bg-background focus:ring-primary/20'
                    }`}
                  />
                </div>
                {shouldShowError('username') && (
                  <p className="text-destructive text-sm flex items-center space-x-2 rtl:space-x-reverse animate-in fade-in duration-300">
                    <AlertCircle className="h-3 w-3" />
                    <span>{errors.username}</span>
                  </p>
                )}
              </div>

              {/* Email Input */}
              <div className="space-y-2">
                <div className="relative">
                  <Mail className={`absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${
                    shouldShowError('email') ? 'text-destructive' : 'text-muted-foreground'
                  }`} />
                  <Input
                    name="email"
                    type="email"
                    placeholder={t('auth.enterEmail')}
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    className={`ps-10 pe-4 py-6 transition-all duration-200 focus:ring-2 ${
                      shouldShowError('email') 
                        ? 'border-destructive bg-destructive/5 focus:ring-destructive/20' 
                        : 'border-border/70 bg-background/50 focus:bg-background focus:ring-primary/20'
                    }`}
                  />
                </div>
                {shouldShowError('email') && (
                  <p className="text-destructive text-sm flex items-center space-x-2 rtl:space-x-reverse animate-in fade-in duration-300">
                    <AlertCircle className="h-3 w-3" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="relative">
                  <Lock className={`absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${
                    shouldShowError('password') ? 'text-destructive' : 'text-muted-foreground'
                  }`} />
                  <Input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t('auth.createPassword')}
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    className={`ps-10 pe-12 py-6 transition-all duration-200 focus:ring-2 ${
                      shouldShowError('password') 
                        ? 'border-destructive bg-destructive/5 focus:ring-destructive/20' 
                        : 'border-border/70 bg-background/50 focus:bg-background focus:ring-primary/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`cursor-pointer absolute end-3 top-1/2 transform -translate-y-1/2 transition-colors duration-200 ${
                      shouldShowError('password') ? 'text-destructive' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                
                {/* Password Strength Indicator */}
                {formData.password && (
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                            level <= passwordStrength
                              ? level === 1 ? 'bg-red-500' :
                                level === 2 ? 'bg-orange-500' :
                                level === 3 ? 'bg-yellow-500' : 'bg-green-500'
                              : 'bg-muted'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {passwordStrength === 0 && t('passwordStrength.enter')}
                      {passwordStrength === 1 && t('passwordStrength.weak')}
                      {passwordStrength === 2 && t('passwordStrength.fair')}
                      {passwordStrength === 3 && t('passwordStrength.good')}
                      {passwordStrength === 4 && t('passwordStrength.strong')}
                    </p>
                  </div>
                )}
                
                {shouldShowError('password') && (
                  <p className="text-destructive text-sm flex items-center space-x-2 rtl:space-x-reverse animate-in fade-in duration-300">
                    <AlertCircle className="h-3 w-3" />
                    <span>{errors.password}</span>
                  </p>
                )}
              </div>

              {/* Confirm Password Input */}
              <div className="space-y-2">
                <div className="relative">
                  <Lock className={`absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 ${
                    shouldShowError('confirmPassword') ? 'text-destructive' : 'text-muted-foreground'
                  }`} />
                  <Input
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder={t('auth.confirmYourPassword')}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={loading}
                    className={`ps-10 pe-12 py-6 transition-all duration-200 focus:ring-2 ${
                      shouldShowError('confirmPassword') 
                        ? 'border-destructive bg-destructive/5 focus:ring-destructive/20' 
                        : 'border-border/70 bg-background/50 focus:bg-background focus:ring-primary/20'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={`cursor-pointer absolute end-3 top-1/2 transform -translate-y-1/2 transition-colors duration-200 ${
                      shouldShowError('confirmPassword') ? 'text-destructive' : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                
                {/* Password Match Indicator */}
                {formData.confirmPassword && formData.password && (
                  <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm animate-in fade-in duration-300">
                    {formData.password === formData.confirmPassword ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-green-600">{t('validation.passwordsMatch')}</span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <span className="text-destructive">{t('validation.passwordsDontMatch')}</span>
                      </>
                    )}
                  </div>
                )}
                
                {shouldShowError('confirmPassword') && (
                  <p className="text-destructive text-sm flex items-center space-x-2 rtl:space-x-reverse animate-in fade-in duration-300">
                    <AlertCircle className="h-3 w-3" />
                    <span>{errors.confirmPassword}</span>
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full py-6 text-base font-semibold transition-all duration-300 bg-primary hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-primary/25"
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <div className="h-4 w-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                    <span>{t('auth.creatingAccount')}</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <UserPlus className="h-4 w-4" />
                    <span>{t('auth.signUp')}</span>
                  </div>
                )}
              </Button>
            </form>

            {/* Sign In Link */}
            <div className="text-center pt-4 border-t border-border/30">
              <p className="text-muted-foreground">
                {t('auth.hasAccount')}{' '}
                <Link 
                  to="/login" 
                  className="cursor-pointer text-primary font-semibold hover:text-primary/80 hover:underline transition-all duration-200"
                >
                  {t('auth.signInHere')}
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Features Preview */}
        <div className="grid grid-cols-3 gap-4 text-center text-xs text-muted-foreground">
          <div className="space-y-1">
            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <MessageCircle className="h-4 w-4 text-primary" />
            </div>
            <span>{t('features.realTimeChat')}</span>
          </div>
          <div className="space-y-1">
            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>
            <span>{t('features.smartThemes')}</span>
          </div>
          <div className="space-y-1">
            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
              <User className="h-4 w-4 text-primary" />
            </div>
            <span>{t('features.easySetup')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register