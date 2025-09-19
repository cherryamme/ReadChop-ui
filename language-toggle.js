// ==================== 语言切换功能 ====================

/**
 * 初始化语言切换功能
 * 从localStorage读取保存的语言设置，并更新界面
 */
function initializeLanguageToggle() {
    // 从localStorage读取保存的语言设置
    const savedLanguage = localStorage.getItem('readchopLanguage');
    if (savedLanguage && (savedLanguage === 'zh' || savedLanguage === 'en')) {
        currentLanguage = savedLanguage;
    }
    
    // 更新语言切换按钮显示
    updateLanguageButton();
    
    // 更新界面文本
    updateLanguageTexts();
}

/**
 * 切换语言
 * 在中文和英文之间切换
 */
function toggleLanguage() {
    currentLanguage = currentLanguage === 'zh' ? 'en' : 'zh';
    
    // 保存语言设置到localStorage
    localStorage.setItem('readchopLanguage', currentLanguage);
    
    // 更新语言切换按钮显示
    updateLanguageButton();
    
    // 更新界面文本
    updateLanguageTexts();
}

/**
 * 更新语言切换按钮显示
 */
function updateLanguageButton() {
    const languageToggle = document.getElementById('languageToggle');
    const languageText = languageToggle.querySelector('.language-text');
    
    if (currentLanguage === 'zh') {
        languageText.textContent = 'EN';
    } else {
        languageText.textContent = '中文';
    }
}

/**
 * 更新界面文本
 * 根据当前语言设置更新所有带有data-zh和data-en属性的元素
 */
function updateLanguageTexts() {
    const elements = document.querySelectorAll('[data-zh][data-en]');
    
    elements.forEach(element => {
        const zhText = element.getAttribute('data-zh');
        const enText = element.getAttribute('data-en');
        
        if (currentLanguage === 'zh') {
            element.textContent = zhText;
        } else {
            element.textContent = enText;
        }
    });
    
    // 更新页面标题
    const title = document.querySelector('title');
    if (title) {
        if (currentLanguage === 'zh') {
            title.textContent = 'readchop 拆分配置工具';
        } else {
            title.textContent = 'readchop Configuration Tool';
        }
    }
    
    // 更新HTML lang属性
    document.documentElement.lang = currentLanguage === 'zh' ? 'zh-CN' : 'en';
}
