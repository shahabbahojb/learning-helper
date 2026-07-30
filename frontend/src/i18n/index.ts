import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

const resources = {
  en: { translation: {
    appName: 'Learning Helper', dashboard: 'Dashboard', topics: 'Topics', dailyReview: 'Daily Review', interview: 'Interview prep',
    categories: 'Categories', tags: 'Tags', drawings: 'Drawings', archive: 'Archive', settings: 'Settings',
    newTopic: 'New topic', search: 'Search your knowledge…', save: 'Save now', saved: 'Saved', saving: 'Saving…', unsaved: 'Unsaved changes',
    signOut: 'Sign out', commandHint: 'Quick actions', welcomeBack: 'Welcome back', continueLearning: 'Continue learning',
  } },
  fa: { translation: {
    appName: 'یار یادگیری', dashboard: 'داشبورد', topics: 'موضوع‌ها', dailyReview: 'مرور روزانه', interview: 'آمادگی مصاحبه',
    categories: 'دسته‌بندی‌ها', tags: 'برچسب‌ها', drawings: 'طراحی‌ها', archive: 'بایگانی', settings: 'تنظیمات',
    newTopic: 'موضوع جدید', search: 'جست‌وجو در دانش شما…', save: 'ذخیره', saved: 'ذخیره شد', saving: 'در حال ذخیره…', unsaved: 'تغییرات ذخیره‌نشده',
    signOut: 'خروج', commandHint: 'دسترسی سریع', welcomeBack: 'خوش آمدید', continueLearning: 'ادامه یادگیری',
  } },
}

void i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem('learning-helper-locale') ?? 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export default i18n
