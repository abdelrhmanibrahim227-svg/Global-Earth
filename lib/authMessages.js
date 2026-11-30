// lib/authMessages.js
// Localized messages for server error codes: [English, Arabic]

const MESSAGES = {
    INVALID_CREDENTIALS: [
        'Incorrect email/phone or password. If you signed up with Google or Facebook, use that button instead.',
        'البيانات غير صحيحة. إن كنت سجّلت بجوجل أو فيسبوك فاستخدم الزر الخاص بهما.',
    ],
    INVALID_INPUT: [
        'Please check the details you entered.',
        'من فضلك راجع البيانات التي أدخلتها.',
    ],
    CONTACT_REQUIRED: [
        'Add a phone number or an email address.',
        'أضف رقم هاتف أو بريداً إلكترونياً.',
    ],
    EMAIL_TAKEN: [
        'This email is already registered. Try signing in.',
        'هذا البريد مسجل بالفعل. جرّب تسجيل الدخول.',
    ],
    PHONE_TAKEN: [
        'This phone number is already registered. Try signing in.',
        'رقم الهاتف هذا مسجل بالفعل. جرّب تسجيل الدخول.',
    ],
    WEAK_PASSWORD: [
        'Choose a stronger password (8+ characters, not common, not your name).',
        'اختر كلمة مرور أقوى (8 أحرف أو أكثر، غير شائعة، ولا تحتوي على اسمك).',
    ],
    INVALID_CODE: [
        'The code is wrong or expired. Request a new one.',
        'الكود غير صحيح أو انتهت صلاحيته. اطلب كوداً جديداً.',
    ],
    FORBIDDEN: ['Request blocked.', 'تم رفض الطلب.'],
    SERVER_ERROR: [
        'Something went wrong. Please try again.',
        'حدث خطأ ما. حاول مرة أخرى.',
    ],
    // Social login errors (?error=...)
    provider_not_configured: [
        'This sign-in method is not available yet.',
        'طريقة الدخول هذه غير متاحة حالياً.',
    ],
    state_mismatch: [
        'Your sign-in session expired. Please try again.',
        'انتهت جلسة الدخول. حاول مرة أخرى.',
    ],
    access_denied: ['Sign-in was cancelled.', 'تم إلغاء تسجيل الدخول.'],
    no_email: [
        'We could not get an email address from that account.',
        'لم نتمكن من الحصول على بريد إلكتروني من هذا الحساب.',
    ],
    email_not_verified: [
        'Your email address is not verified with that provider.',
        'بريدك الإلكتروني غير مؤكد لدى هذه الجهة.',
    ],
    use_password: [
        'An account with this email already exists. Sign in with your password, or use "Forgot password" once to verify your email, then you can use Google/Facebook.',
        'يوجد حساب بهذا البريد بكلمة مرور. سجّل الدخول بها، أو استخدم «نسيت كلمة المرور» مرة لتأكيد بريدك ثم يمكنك استخدام جوجل/فيسبوك.',
    ],
    oauth_failed: [
        'Sign-in failed. Please try again.',
        'فشل تسجيل الدخول. حاول مرة أخرى.',
    ],
}

// result = server JSON ({ code, message, retryAfter })
export function authMessage(result, ar) {
    const code = typeof result === 'string' ? result : result?.code

    if (code === 'RATE_LIMITED') {
        const minutes = Math.max(1, Math.ceil(Number(result?.retryAfter || 60) / 60))
        return ar
            ? `محاولات كثيرة. حاول مرة أخرى بعد ${minutes} دقيقة.`
            : `Too many attempts. Try again in ${minutes} minute${minutes > 1 ? 's' : ''}.`
    }

    const entry = MESSAGES[code]
    if (entry) return entry[ar ? 1 : 0]

    return (typeof result === 'object' && result?.message) || MESSAGES.SERVER_ERROR[ar ? 1 : 0]
}
