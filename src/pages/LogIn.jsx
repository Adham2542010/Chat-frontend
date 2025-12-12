import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { 
  Eye, 
  EyeOff, 
  Mail, 
  Lock, 
  MessageCircle, 
  Sparkles,
  LogIn
} from 'lucide-react'

const Login = () => {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({ email: '', password: '', form: '' })
  const { login } = useAuth()
  const navigate = useNavigate()

  const validate = () => {
    const newErrors = { email: '', password: '', form: '' }
    if (!formData.email) newErrors.email = t('validation.emailRequired')
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = t('validation.emailInvalid')
    if (!formData.password) newErrors.password = t('validation.passwordRequired')
    setErrors(newErrors)
    return !newErrors.email && !newErrors.password
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({ email: '', password: '', form: '' })

    if (!validate()) return

    setLoading(true)
    try {
      await login(formData.email, formData.password)
      navigate('/chat')
    } catch (error) {
      setErrors((prev) => ({ ...prev, form: t('validation.invalidCredentials') }))
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }))
    setErrors((prev) => ({ ...prev, [name]: '' }))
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
            {t('auth.welcomeBack')}
          </p>
        </div>

        {/* Login Card */}
        <Card className="bg-card/80 backdrop-blur-sm border-border/50 shadow-2xl transition-all duration-300 hover:shadow-primary/10 hover:shadow-xl">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
              <LogIn className="h-6 w-6" />
              {t('auth.signIn')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Email Input */}
              <div className="space-y-2">
                <div className="relative">
                  <Mail className="absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    name="email"
                    type="email"
                    placeholder={t('auth.enterEmail')}
                    value={formData.email}
                    onChange={handleChange}
                    disabled={loading}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby="email-error"
                    className={`ps-10 pe-4 py-6 bg-background/50 focus:bg-background transition-all duration-200 focus:ring-2 focus:ring-primary/20 ${errors.email ? 'border-destructive focus:ring-destructive/20' : 'border-border/70'}`}
                  />
                </div>
                {errors.email && (
                  <p id="email-error" className="text-sm text-destructive">{errors.email}</p>
                )}
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="relative">
                  <Lock className="absolute start-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder={t('auth.enterPassword')}
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby="password-error"
                    className={`ps-10 pe-12 py-6 bg-background/50 focus:bg-background transition-all duration-200 focus:ring-2 focus:ring-primary/20 ${errors.password ? 'border-destructive focus:ring-destructive/20' : 'border-border/70'}`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="cursor-pointer absolute end-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p id="password-error" className="text-sm text-destructive">{errors.password}</p>
                )}
              </div>

              {/* Form-level error */}
              {errors.form && (
                <div role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded px-3 py-2">
                  {errors.form}
                </div>
              )}

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full py-6 text-base font-semibold transition-all duration-300 bg-primary hover:bg-primary/90 hover:scale-[1.02] active:scale-[0.98] shadow-lg hover:shadow-primary/25"
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <div className="h-4 w-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                    <span>{t('auth.signingIn')}</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <LogIn className="h-4 w-4" />
                    <span>{t('auth.signIn')}</span>
                  </div>
                )}
              </Button>
            </form>

            {/* Sign Up Link */}
            <div className="text-center pt-4 border-t border-border/30">
              <p className="text-muted-foreground">
                {t('auth.noAccount')}{' '}
                <Link 
                  to="/register" 
                  className="cursor-pointer text-primary font-semibold hover:text-primary/80 hover:underline transition-all duration-200"
                >
                  {t('auth.createOne')}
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
              <Lock className="h-4 w-4 text-primary" />
            </div>
            <span>{t('features.secure')}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login