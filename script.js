
/**
 * readchop 拆分配置工具
 * 
 * 功能特性：
 * - 可视化序列结构示意图
 * - 动态配置表格管理
 * - 实时参数验证
 * - 代码生成和导出
 * - 响应式设计
 * 
 * 作者：优化版本
 * 版本：2.0.0
 */

// 全局变量
let rowCount = 1;
const maxRows = 3;

// 语言切换相关变量
let currentLanguage = 'zh'; // 默认中文

// DOM 元素缓存
const tableBody = document.getElementById('tableBody');
const addRowBtn = document.getElementById('addRowBtn');
const optionsModal = document.getElementById('optionsModal');

// Barcode 框元素
const barcodeElements = {
    left: document.querySelector('.left-barcode .barcode-label'),
    right: document.querySelector('.right-barcode .barcode-label'),
    barcode2LeftBox: document.querySelector('.barcode2-left'),
    barcode2RightBox: document.querySelector('.barcode2-right'),
    barcode3LeftBox: document.querySelector('.barcode3-left'),
    barcode3RightBox: document.querySelector('.barcode3-right'),
    barcode2LeftLabel: document.querySelector('.barcode2-left .barcode-label'),
    barcode2RightLabel: document.querySelector('.barcode2-right .barcode-label'),
    barcode3LeftLabel: document.querySelector('.barcode3-left .barcode-label'),
    barcode3RightLabel: document.querySelector('.barcode3-right .barcode-label')
};

/**
 * 页面初始化
 * 设置事件监听器、更新UI状态、初始化配置
 */
document.addEventListener('DOMContentLoaded', function() {
    updateAddButtonState();
    setupEventListeners();
    refreshDiagram();
    initializeFusionMode();
    initializeOptionsConfigs();
    // 初始化按钮修改状态指示器
    updateButtonModificationIndicators();
    // 初始化窗口大小标注
    updateWindowSizeLabels();
    // 初始化语言切换
    initializeLanguageToggle();
});

/**
 * 设置事件监听器
 * 绑定各种用户交互事件
 */
function setupEventListeners() {
    addRowBtn.addEventListener('click', addNewRow);
    
    // 监听输入框失去焦点时的变化
    tableBody.addEventListener('blur', function(e) {
        if (e.target.classList.contains('seq-input') || e.target.classList.contains('tag-input')) {
            validateInput(e.target);
            updateFusionPatternIfNeeded();
            // 延迟更新剪刀显示，确保所有数据保存完成后再执行
            setTimeout(() => {
                const configData = collectConfigData();
                updateScissorsDisplay(configData);
            }, 100);
        }
    }, true);
    
    // 监听fusion模式勾选框变化
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    if (fusionCheckbox) {
        fusionCheckbox.addEventListener('change', handleFusionModeChange);
    }
}

// 添加新行
function addNewRow() {
    if (rowCount >= maxRows) {
        alert(`最多只能添加 ${maxRows} 行配置`);
        return;
    }
    
    const newRow = createConfigRow();
    tableBody.appendChild(newRow);
    rowCount++;
    updateAddButtonState();
    
    // 更新barcode框的显示状态
    updateBarcodeVisibility(rowCount);
    // 重新计算并更新所有行的barcode标签
    updateBarcodeLabels();
    const configData = collectConfigData();
    updateScissorsDisplay(configData);
    
    // 添加动画效果
    newRow.style.opacity = '0';
    newRow.style.transform = 'translateY(20px)';
    setTimeout(() => {
        newRow.style.transition = 'all 0.3s ease';
        newRow.style.opacity = '1';
        newRow.style.transform = 'translateY(0)';
    }, 10);
}

// 创建配置行
function createConfigRow() {
    const row = document.createElement('tr');
    row.className = 'config-row';
    
    // 根据当前行数确定barcode标签
    const barcodeLabel = `Barcode${rowCount + 1}`;
    
    row.innerHTML = `
        <td class="barcode-label-cell">
            <span class="barcode-text">${barcodeLabel}</span>
            <button class="arrow-button" onclick="handleArrowClick(this)">
                <span class="arrow-icon">→</span>
            </button>
        </td>
        <td>
            <textarea placeholder="如: ATGCGTA&#10;ATGCGTC&#10;ATGCGTG" class="seq-input" data-type="5seq" rows="3"></textarea>
        </td>
        <td>
            <textarea placeholder="如: FLAG&#10;MYC&#10;HA" class="tag-input" data-type="5tag" rows="3"></textarea>
        </td>
        <td>
            <textarea placeholder="如: CGTACGT&#10;CGTACGC&#10;CGTACGG" class="seq-input" data-type="3seq" rows="3"></textarea>
        </td>
        <td>
            <textarea placeholder="如: HA&#10;V5&#10;FLAG" class="tag-input" data-type="3tag" rows="3"></textarea>
        </td>
        <td>
            <button class="options-btn" onclick="openOptionsModal(this)">
                <span class="gear-icon">⚙</span>
            </button>
        </td>
        <td>
            <button class="delete-btn" onclick="deleteRow(this)">
                <span class="trash-icon">✕</span>
            </button>
        </td>
    `;
    
    return row;
}

// 删除行
function deleteRow(button) {
    const row = button.closest('tr');
    if (rowCount <= 1) {
        showDeleteWarningToast();
        return;
    }
    
    // 获取要删除的行索引
    const rowIndex = Array.from(tableBody.children).indexOf(row);
    
    // 添加删除动画
    row.style.transition = 'all 0.3s ease';
    row.style.opacity = '0';
    row.style.transform = 'translateX(-100%)';
    
    setTimeout(() => {
        row.remove();
        rowCount--;
        
        // 同步删除optionsConfigs中对应的数据
        deleteOptionsConfigForRow(rowIndex);
        
        // 重新整理optionsConfigs的索引
        reindexOptionsConfigs();
        
        updateAddButtonState();
        // 更新barcode框的显示状态
        updateBarcodeVisibility(rowCount);
        // 重新计算并更新所有行的barcode标签
        updateBarcodeLabels();
        
        // 更新剪刀显示
        const configData = collectConfigData();
        updateScissorsDisplay(configData);
    }, 300);
}

// 删除指定行的选项配置
function deleteOptionsConfigForRow(rowIndex) {
    if (optionsConfigs[rowIndex] !== undefined) {
        delete optionsConfigs[rowIndex];
        // console.log(`已删除第 ${rowIndex + 1} 行的选项配置`);
    }
}

// 重新整理optionsConfigs的索引
function reindexOptionsConfigs() {
    const newOptionsConfigs = {};
    const rows = tableBody.querySelectorAll('.config-row');
    
    // 创建一个映射，将当前行的DOM元素映射到其新的索引
    const rowToNewIndex = new Map();
    rows.forEach((row, newIndex) => {
        rowToNewIndex.set(row, newIndex);
    });
    
    // 遍历所有现有的optionsConfigs，找到对应的行并重新分配索引
    Object.keys(optionsConfigs).forEach(oldIndexStr => {
        const oldIndex = parseInt(oldIndexStr);
        const oldRow = tableBody.children[oldIndex];
        
        if (oldRow && rowToNewIndex.has(oldRow)) {
            const newIndex = rowToNewIndex.get(oldRow);
            newOptionsConfigs[newIndex] = optionsConfigs[oldIndex];
        }
    });
    
    optionsConfigs = newOptionsConfigs;
    
    // 保存到localStorage
    localStorage.setItem('readchopOptionsConfigs', JSON.stringify(optionsConfigs));
    
    // console.log('已重新整理optionsConfigs索引:', optionsConfigs);
}

// 更新添加按钮状态
function updateAddButtonState() {
    if (rowCount >= maxRows) {
        addRowBtn.disabled = true;
        addRowBtn.title = `最多只能添加 ${maxRows} 行配置`;
    } else {
        addRowBtn.disabled = false;
        addRowBtn.title = '添加新行';
    }
}

// 更新所有行的barcode标签
function updateBarcodeLabels() {
    const rows = tableBody.querySelectorAll('.config-row');
    rows.forEach((row, index) => {
        const barcodeTextElement = row.querySelector('.barcode-text');
        if (barcodeTextElement) {
            const barcodeLabel = `Barcode${index + 1}`;
            barcodeTextElement.textContent = barcodeLabel;
        }
    });
    
    // console.log(`已更新所有行的barcode标签，当前共${rows.length}行`);
}

// 刷新示意图
function refreshDiagram() {
    const configData = collectConfigData();
    updateSequenceDisplay(configData);
    updateScissorsDisplay(configData);
    updateWindowSizeLabels();
}

// 收集配置数据
function collectConfigData() {
    const rows = tableBody.querySelectorAll('.config-row');
    const configData = [];
    
    rows.forEach((row, index) => {
        const inputs = row.querySelectorAll('textarea');
        const data = {};
        
        inputs.forEach(input => {
            const type = input.dataset.type;
            const value = input.value;
            // 将多行文本转换为数组，过滤空行
            data[type] = value ? value.split('\n').filter(line => line.trim() !== '') : [];
        });
        
        // 添加选项配置
        data.options = getOptionsConfig(index);
        
        configData.push(data);
    });
    
    return configData;
}

// 更新序列结构显示
function updateSequenceDisplay(configData) {
    updateBarcodeVisibility(configData.length);
    
    // console.log('当前配置:', {
    //     totalRows: configData.length
    // });
}

// 更新窗口大小标注
function updateWindowSizeLabels() {
    const globalConfig = getCurrentGlobalConfig();
    const leftWindowSize = globalConfig.windowsLeft || 400;
    const rightWindowSize = globalConfig.windowsRight || 400;
    
    const leftWindowElement = document.getElementById('leftWindowSize');
    const rightWindowElement = document.getElementById('rightWindowSize');
    
    if (leftWindowElement) {
        leftWindowElement.textContent = `${leftWindowSize}bp`;
    }
    
    if (rightWindowElement) {
        rightWindowElement.textContent = `${rightWindowSize}bp`;
    }
    
    // console.log('窗口大小标注已更新:', {
    //     leftWindowSize,
    //     rightWindowSize
    // });
}

// 更新剪刀显示
function updateScissorsDisplay(configData) {
    // console.log('🔄 开始执行剪刀显示更新，更新config...');
    saveGlobalConfig();
    // 获取全局配置中的trim_mode值

    const globalConfig = getCurrentGlobalConfig();
    const trimMode = globalConfig.trimMode || 0;
    
    // 计算barcode数量
    const barcodeCount = configData.length;
    
    // 计算剪刀位置
    // 左侧剪刀位置：barcode数量 - trim_mode + 1
    const leftScissorsPosition = barcodeCount + 1 - trimMode;
    // 右侧剪刀位置：8 - barcode数量 + trim_mode
    const rightScissorsPosition = 8 - barcodeCount + trimMode;
    
    // 输出关键信息到控制台
    // console.log('=== 剪刀显示更新（延迟执行） ===');
    // console.log('配置数据:', configData);
    // console.log('全局配置:', globalConfig);
    // console.log('剪刀位置计算:', {
    //     barcodeCount,
    //     trimN,
    //     leftScissorsPosition,
    //     rightScissorsPosition,
    //     计算公式: {
    //         左侧: `barcode数量(${barcodeCount}) - trim_n(${trimN}) = ${leftScissorsPosition}`,
    //         右侧: `8 - barcode数量(${barcodeCount}) + trim_n(${trimN}) = ${rightScissorsPosition}`
    //     }
    // });
    
    // 验证计算结果
    if (leftScissorsPosition < 1 || leftScissorsPosition > 8) {
        // console.warn(`⚠️ 左侧剪刀位置超出范围: ${leftScissorsPosition} (应在1-8之间)`);
    }
    if (rightScissorsPosition < 1 || rightScissorsPosition > 8) {
        // console.warn(`⚠️ 右侧剪刀位置超出范围: ${rightScissorsPosition} (应在1-8之间)`);
    }
    
    // 隐藏所有剪刀
    // console.log('隐藏所有剪刀元素...');
    for (let i = 1; i <= 8; i++) {
        const scissorsElement = document.querySelector(`.scissors-${i}`);
        if (scissorsElement) {
            scissorsElement.style.display = 'none';
        }
    }
    
    // 显示计算出的剪刀位置
    if (leftScissorsPosition >= 1 && leftScissorsPosition <= 8) {
        const leftScissorsElement = document.querySelector(`.scissors-${leftScissorsPosition}`);
        if (leftScissorsElement) {
            leftScissorsElement.style.display = 'block';
            // console.log(`✅ 显示左侧剪刀位置: ${leftScissorsPosition}`);
        } else {
            // console.error(`❌ 找不到左侧剪刀元素: .scissors-${leftScissorsPosition}`);
        }
    }
    
    if (rightScissorsPosition >= 1 && rightScissorsPosition <= 8) {
        const rightScissorsElement = document.querySelector(`.scissors-${rightScissorsPosition}`);
        if (rightScissorsElement) {
            rightScissorsElement.style.display = 'block';
            // console.log(`✅ 显示右侧剪刀位置: ${rightScissorsPosition}`);
        } else {
            // console.error(`❌ 找不到右侧剪刀元素: .scissors-${rightScissorsPosition}`);
        }
    }
    
    // console.log('=== 剪刀显示更新完成 ===');
}


// 根据配置行数显示/隐藏barcode2和barcode3
function updateBarcodeVisibility(rowCount) {
    // 第二行存在则显示barcode2（左右成对）
    if (rowCount >= 2) {
        barcodeElements.barcode2LeftBox.style.display = 'flex';
        barcodeElements.barcode2RightBox.style.display = 'flex';
    } else {
        barcodeElements.barcode2LeftBox.style.display = 'none';
        barcodeElements.barcode2RightBox.style.display = 'none';
    }
    
    // 第三行存在则显示barcode3（左右成对）
    if (rowCount >= 3) {
        barcodeElements.barcode3LeftBox.style.display = 'flex';
        barcodeElements.barcode3RightBox.style.display = 'flex';
    } else {
        barcodeElements.barcode3LeftBox.style.display = 'none';
        barcodeElements.barcode3RightBox.style.display = 'none';
    }
}

// 从序列生成Barcode标识
function generateBarcodeFromSequence(sequence) {
    if (!sequence || sequence.length === 0) {
        return 'Barcode';
    }
    
    // 取序列的前3个字符作为barcode标识
    const prefix = sequence.substring(0, 3).toUpperCase();
    
    // 根据序列长度生成数字后缀
    const lengthSuffix = sequence.length.toString().padStart(2, '0');
    
    return `${prefix}${lengthSuffix}`;
}

// 打开选项弹窗
function openOptionsModal(button) {
    const row = button.closest('tr');
    const rowIndex = Array.from(tableBody.children).indexOf(row);
    
    // 存储当前编辑的行索引
    optionsModal.dataset.rowIndex = rowIndex;
    
    // 加载当前行的选项配置
    loadOptionsConfig(rowIndex);
    
    // console.log(`打开第 ${rowIndex + 1} 行的选项弹窗`);
    
    optionsModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// 关闭选项弹窗
function closeOptionsModal() {
    // 保存当前行的选项配置
    const rowIndex = optionsModal.dataset.rowIndex;
    if (rowIndex !== undefined) {
        saveOptionsConfig(parseInt(rowIndex));
    }
    
    optionsModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    
    // 更新按钮状态指示器
    updateOptionsButtonsModificationIndicators();
    updateCodeAndDownloadButtonsIndicators();
}

// 选项配置数据管理
let optionsConfigs = {};

// 默认选项配置
const defaultOptionsConfig = {
    patternErrorRate5: 0.2,
    patternErrorRate3: 0.2,
    match: 'single'
};

// 验证错误率值
function validateErrorRate(value) {
    const num = parseFloat(value);
    return !isNaN(num) && num >= 0 && num <= 1;
}

// 加载选项配置
function loadOptionsConfig(rowIndex) {
    const config = optionsConfigs[rowIndex] || { ...defaultOptionsConfig };
    
    // 更新UI
    const patternErrorRate5Input = document.getElementById('patternErrorRate5');
    const patternErrorRate3Input = document.getElementById('patternErrorRate3');
    const matchSelect = document.getElementById('match');
    
    if (patternErrorRate5Input) {
        patternErrorRate5Input.value = config.patternErrorRate5;
        updateOptionsInputStyle('patternErrorRate5', config.patternErrorRate5);
    }
    
    if (patternErrorRate3Input) {
        patternErrorRate3Input.value = config.patternErrorRate3;
        updateOptionsInputStyle('patternErrorRate3', config.patternErrorRate3);
    }
    
    if (matchSelect) {
        matchSelect.value = config.match;
        updateOptionsInputStyle('match', config.match);
    }
    
    // 添加事件监听器
    addOptionsEventListeners();
}

// 保存选项配置
function saveOptionsConfig(rowIndex) {
    const patternErrorRate5Input = document.getElementById('patternErrorRate5');
    const patternErrorRate3Input = document.getElementById('patternErrorRate3');
    const matchSelect = document.getElementById('match');
    
    if (patternErrorRate5Input && patternErrorRate3Input && matchSelect) {
        const patternErrorRate5Value = parseFloat(patternErrorRate5Input.value);
        const patternErrorRate3Value = parseFloat(patternErrorRate3Input.value);
        
        // 验证错误率值（范围0-0.5）
        if (!validateErrorRate(patternErrorRate5Value) || patternErrorRate5Value > 0.5) {
            alert('5\'端错误率格式错误！请输入0-0.5之间的数值');
            patternErrorRate5Input.focus();
            return false;
        }
        
        if (!validateErrorRate(patternErrorRate3Value) || patternErrorRate3Value > 0.5) {
            alert('3\'端错误率格式错误！请输入0-0.5之间的数值');
            patternErrorRate3Input.focus();
            return false;
        }
        
        optionsConfigs[rowIndex] = {
            patternErrorRate5: patternErrorRate5Value,
            patternErrorRate3: patternErrorRate3Value,
            match: matchSelect.value
        };
        
        // 保存到localStorage
        localStorage.setItem('readchopOptionsConfigs', JSON.stringify(optionsConfigs));
        
        // console.log(`已保存第 ${rowIndex + 1} 行的选项配置:`, optionsConfigs[rowIndex]);
        return true;
    }
    return false;
}

// 检测选项值是否为默认值
function isOptionsDefaultValue(elementId, value) {
    const defaultValue = defaultOptionsConfig[elementId];
    if (elementId === 'patternErrorRate5' || elementId === 'patternErrorRate3') {
        return parseFloat(value) === defaultValue;
    } else {
        return value === defaultValue.toString();
    }
}

// 更新选项输入框样式
function updateOptionsInputStyle(elementId, value) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    // 移除现有的样式类
    element.classList.remove('default-value', 'user-input');
    
    // 根据是否为默认值添加相应的类
    if (isOptionsDefaultValue(elementId, value)) {
        element.classList.add('default-value');
    } else {
        element.classList.add('user-input');
    }
}

// 添加选项事件监听器
function addOptionsEventListeners() {
    const patternErrorRate5Input = document.getElementById('patternErrorRate5');
    const patternErrorRate3Input = document.getElementById('patternErrorRate3');
    const matchSelect = document.getElementById('match');
    
    if (patternErrorRate5Input) {
        patternErrorRate5Input.removeEventListener('input', handleOptionsInput);
        patternErrorRate5Input.addEventListener('input', handleOptionsInput);
    }
    
    if (patternErrorRate3Input) {
        patternErrorRate3Input.removeEventListener('input', handleOptionsInput);
        patternErrorRate3Input.addEventListener('input', handleOptionsInput);
    }
    
    if (matchSelect) {
        matchSelect.removeEventListener('change', handleOptionsInput);
        matchSelect.addEventListener('change', handleOptionsInput);
    }
}

// 处理选项输入变化
function handleOptionsInput(event) {
    const element = event.target;
    const elementId = element.id;
    let value = element.value;
    
    // 对于错误率输入框，进行实时格式验证（范围0-0.5）
    if (elementId === 'patternErrorRate5' || elementId === 'patternErrorRate3') {
        const numValue = parseFloat(value);
        
        // 如果输入不为空且格式不正确，添加错误样式
        if (value && (!validateErrorRate(numValue) || numValue > 0.5)) {
            element.style.borderColor = '#dc2626';
            element.style.backgroundColor = '#fef2f2';
        } else {
            element.style.borderColor = '';
            element.style.backgroundColor = '';
        }
    }
    
    // 更新样式
    updateOptionsInputStyle(elementId, value);
}

// 获取选项配置
function getOptionsConfig(rowIndex) {
    return optionsConfigs[rowIndex] || { ...defaultOptionsConfig };
}

// 初始化选项配置
function initializeOptionsConfigs() {
    const saved = localStorage.getItem('readchopOptionsConfigs');
    if (saved) {
        try {
            optionsConfigs = JSON.parse(saved);
        } catch (e) {
            // console.error('解析选项配置失败:', e);
            optionsConfigs = {};
        }
    }
}

// 点击弹窗外部关闭
window.addEventListener('click', function(event) {
    if (event.target === optionsModal) {
        closeOptionsModal();
    }
    if (event.target === document.getElementById('globalConfigModal')) {
        closeGlobalConfigModal();
    }
    if (event.target === document.getElementById('codeModal')) {
        closeCodeModal();
    }
});

// 键盘事件处理
document.addEventListener('keydown', function(event) {
    // ESC 键关闭弹窗
    if (event.key === 'Escape') {
        if (optionsModal.style.display === 'block') {
            closeOptionsModal();
        }
        if (document.getElementById('globalConfigModal').style.display === 'block') {
            closeGlobalConfigModal();
        }
        if (document.getElementById('codeModal').style.display === 'block') {
            closeCodeModal();
        }
    }
    
    // Ctrl+Enter 刷新示意图
    if (event.ctrlKey && event.key === 'Enter') {
        refreshDiagram();
    }
});

// 输入验证
function validateInput(input) {
    const value = input.value;
    const type = input.dataset.type;
    
    // 清除之前的错误状态
    clearInputErrorState(input);
    
    // 序列输入验证（只允许ATCG字母，去除空行）
    if (type.includes('seq')) {
        // 去除空行并验证
        const lines = value.split('\n').filter(line => line.trim() !== '');
        let allValid = true;
        let invalidChars = [];
        
        for (let line of lines) {
            const trimmedLine = line.trim();
            // 检查是否只包含ATCG字母（不区分大小写）
            const validChars = /^[ATCG]*$/i;
            if (!validChars.test(trimmedLine)) {
                allValid = false;
                // 找出无效字符
                const invalidChar = trimmedLine.match(/[^ATCG]/i);
                if (invalidChar && !invalidChars.includes(invalidChar[0])) {
                    invalidChars.push(invalidChar[0]);
                }
            }
        }
        
        if (!allValid) {
            setInputErrorState(input, `序列只能包含 A, T, C, G 字母。发现无效字符: ${invalidChars.join(', ')}`);
            return false;
        } else {
            // 如果验证通过，更新输入框内容（去除空行）
            const cleanedValue = lines.join('\n');
            if (cleanedValue !== value) {
                input.value = cleanedValue;
                // 触发input事件以更新其他相关逻辑
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }
    }
    
    // 标签输入验证（不允许特殊字符，去除空行）
    if (type.includes('tag')) {
        // 去除空行并验证
        const lines = value.split('\n').filter(line => line.trim() !== '');
        let allValid = true;
        let invalidChars = [];
        
        for (let line of lines) {
            const trimmedLine = line.trim();
            // 检查是否只包含字母、数字、下划线和连字符
            const validChars = /^[a-zA-Z0-9_-]*$/;
            if (!validChars.test(trimmedLine)) {
                allValid = false;
                // 找出无效字符
                const invalidChar = trimmedLine.match(/[^a-zA-Z0-9_-]/);
                if (invalidChar && !invalidChars.includes(invalidChar[0])) {
                    invalidChars.push(invalidChar[0]);
                }
            }
        }
        
        if (!allValid) {
            setInputErrorState(input, `标签只能包含字母、数字、下划线和连字符，每行一个标签。发现无效字符: ${invalidChars.join(', ')}`);
            return false;
        } else {
            // 如果验证通过，更新输入框内容（去除空行）
            const cleanedValue = lines.join('\n');
            if (cleanedValue !== value) {
                input.value = cleanedValue;
                // 触发input事件以更新其他相关逻辑
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }
    }
    
    // 执行行数一致性校验
    validateRowConsistency(input);
    
    return true;
}

// 设置输入框错误状态
function setInputErrorState(input, message) {
    // 添加错误样式
    input.classList.add('input-error');
    input.style.borderColor = '#ef4444';
    input.style.backgroundColor = '#fef2f2';
    input.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.1)';
    input.title = message;
    
    // 添加震动动画
    input.style.animation = 'shake 0.5s ease-in-out';
    
    // 震动动画结束后再显示错误消息，避免重影
    setTimeout(() => {
        input.style.animation = '';
        // 创建或更新错误消息
        showInputErrorMessage(input, message);
    }, 500);
}

// 清除输入框错误状态
function clearInputErrorState(input) {
    input.classList.remove('input-error');
    input.style.borderColor = '';
    input.style.backgroundColor = '';
    input.style.boxShadow = '';
    input.title = '';
    
    // 移除错误消息
    hideInputErrorMessage(input);
}

// 显示输入框错误消息
function showInputErrorMessage(input, message) {
    // 移除之前的错误消息
    hideInputErrorMessage(input);
    
    // 创建错误消息元素
    const errorMsg = document.createElement('div');
    errorMsg.className = 'input-error-message';
    errorMsg.textContent = message;
    
    // 将错误消息插入到输入框后面
    input.parentNode.insertBefore(errorMsg, input.nextSibling);
    
    // 添加显示动画
    setTimeout(() => {
        errorMsg.classList.add('show');
    }, 10);
}

// 隐藏输入框错误消息
function hideInputErrorMessage(input) {
    const existingError = input.parentNode.querySelector('.input-error-message');
    if (existingError) {
        existingError.classList.remove('show');
        setTimeout(() => {
            if (existingError.parentNode) {
                existingError.parentNode.removeChild(existingError);
            }
        }, 300);
    }
}

// 校验行数一致性
function validateRowConsistency(input) {
    const row = input.closest('tr');
    const inputs = row.querySelectorAll('textarea');
    
    // 获取5'序列和5'标签的行数
    const seq5Input = row.querySelector('textarea[data-type="5seq"]');
    const tag5Input = row.querySelector('textarea[data-type="5tag"]');
    const seq3Input = row.querySelector('textarea[data-type="3seq"]');
    const tag3Input = row.querySelector('textarea[data-type="3tag"]');
    
    const seq5Lines = seq5Input.value.split('\n').filter(line => line.trim() !== '').length;
    const tag5Lines = tag5Input.value.split('\n').filter(line => line.trim() !== '').length;
    const seq3Lines = seq3Input.value.split('\n').filter(line => line.trim() !== '').length;
    const tag3Lines = tag3Input.value.split('\n').filter(line => line.trim() !== '').length;
    
    // 校验5'序列和5'标签行数一致
    if (seq5Lines !== tag5Lines && (seq5Lines > 0 || tag5Lines > 0)) {
        setInputWarningState(seq5Input, `5'序列和5'标签行数不一致（序列: ${seq5Lines}行，标签: ${tag5Lines}行）`);
        setInputWarningState(tag5Input, `5'序列和5'标签行数不一致（序列: ${seq5Lines}行，标签: ${tag5Lines}行）`);
    } else {
        // 如果之前没有其他错误，清除警告状态
        if (!seq5Input.classList.contains('input-error')) {
            clearInputWarningState(seq5Input);
        }
        if (!tag5Input.classList.contains('input-error')) {
            clearInputWarningState(tag5Input);
        }
    }
    
    // 校验3'序列和3'标签行数一致
    if (seq3Lines !== tag3Lines && (seq3Lines > 0 || tag3Lines > 0)) {
        setInputWarningState(seq3Input, `3'序列和3'标签行数不一致（序列: ${seq3Lines}行，标签: ${tag3Lines}行）`);
        setInputWarningState(tag3Input, `3'序列和3'标签行数不一致（序列: ${seq3Lines}行，标签: ${tag3Lines}行）`);
    } else {
        // 如果之前没有其他错误，清除警告状态
        if (!seq3Input.classList.contains('input-error')) {
            clearInputWarningState(seq3Input);
        }
        if (!tag3Input.classList.contains('input-error')) {
            clearInputWarningState(tag3Input);
        }
    }
}

// 设置输入框警告状态
function setInputWarningState(input, message) {
    // 如果已经有错误状态，不覆盖
    if (input.classList.contains('input-error')) {
        return;
    }
    
    // 添加警告样式
    input.classList.add('input-warning');
    input.style.borderColor = '#f59e0b';
    input.style.backgroundColor = '#fffbeb';
    input.style.boxShadow = '0 0 0 3px rgba(245, 158, 11, 0.1)';
    input.title = message;
    
    // 创建或更新警告消息
    showInputWarningMessage(input, message);
}

// 清除输入框警告状态
function clearInputWarningState(input) {
    input.classList.remove('input-warning');
    input.style.borderColor = '';
    input.style.backgroundColor = '';
    input.style.boxShadow = '';
    input.title = '';
    
    // 移除警告消息
    hideInputWarningMessage(input);
}

// 显示输入框警告消息
function showInputWarningMessage(input, message) {
    // 移除之前的警告消息
    hideInputWarningMessage(input);
    
    // 创建警告消息元素
    const warningMsg = document.createElement('div');
    warningMsg.className = 'input-warning-message';
    warningMsg.textContent = message;
    
    // 将警告消息插入到输入框后面
    input.parentNode.insertBefore(warningMsg, input.nextSibling);
    
    // 添加显示动画
    setTimeout(() => {
        warningMsg.classList.add('show');
    }, 10);
}

// 隐藏输入框警告消息
function hideInputWarningMessage(input) {
    const existingWarning = input.parentNode.querySelector('.input-warning-message');
    if (existingWarning) {
        existingWarning.classList.remove('show');
        setTimeout(() => {
            if (existingWarning.parentNode) {
                existingWarning.parentNode.removeChild(existingWarning);
            }
        }, 300);
    }
}



// 全局配置弹窗函数
function openGlobalConfigModal() {
    const modal = document.getElementById('globalConfigModal');
    modal.style.display = 'block';
    // 加载当前配置
    loadGlobalConfig();
    // 添加输入事件监听器
    addGlobalConfigEventListeners();
}

function closeGlobalConfigModal() {
    const modal = document.getElementById('globalConfigModal');
    modal.style.display = 'none';
    // 保存配置
    saveGlobalConfig();
    
    // 更新按钮状态指示器
    updateGlobalConfigButtonIndicator();
    updateCodeAndDownloadButtonsIndicators();
}

// 全局配置数据管理
let globalConfig = {
    threads: 20,
    minLength: 100,
    fusion: '',
    fusionErrorRate: 0.2,
    windowsLeft: 400,
    windowsRight: 400,
    writeType: 'type',
    pos: false,
    fusionModeEnabled: false,
    shift: 3,
    maxdist: 4,
    idSep: '%',
    trimMode: 0,
    num: 500000
};

// 默认配置值
const defaultConfig = {
    threads: 20,
    minLength: 100,
    fusion: '',
    fusionErrorRate: 0.2,
    windowsLeft: 400,
    windowsRight: 400,
    writeType: 'type',
    pos: false,
    fusionModeEnabled: false,
    shift: 3,
    maxdist: 4,
    idSep: '%',
    trimMode: 0,
    num: 500000
};

// 检测值是否为默认值
function isDefaultValue(elementId, value) {
    const defaultValue = defaultConfig[elementId];
    if (elementId === 'pos' || elementId === 'fusionModeEnabled') {
        return value === defaultValue;
    } else if (elementId === 'fusionErrorRate') {
        return parseFloat(value) === defaultValue;
    } else if (elementId === 'threads' || elementId === 'minLength' || elementId === 'windowsLeft' || elementId === 'windowsRight' || elementId === 'shift' || elementId === 'maxdist' || elementId === 'trimMode' || elementId === 'num') {
        return parseInt(value) === defaultValue;
    } else {
        return value === defaultValue.toString();
    }
}

// 检测全局配置是否有用户自定义修改
function hasGlobalConfigChanges() {
    const currentConfig = getCurrentGlobalConfig();
    const defaults = defaultConfig;
    
    return currentConfig.threads !== defaults.threads ||
           currentConfig.minLength !== defaults.minLength ||
           currentConfig.windowsLeft !== defaults.windowsLeft ||
           currentConfig.windowsRight !== defaults.windowsRight ||
           currentConfig.writeType !== defaults.writeType ||
           currentConfig.shift !== defaults.shift ||
           currentConfig.maxdist !== defaults.maxdist ||
           currentConfig.idSep !== defaults.idSep ||
           currentConfig.trimMode !== defaults.trimMode ||
           currentConfig.num !== defaults.num ||
           currentConfig.pos !== defaults.pos ||
           (currentConfig.fusionModeEnabled && currentConfig.fusion.trim()) ||
           currentConfig.fusionErrorRate !== defaults.fusionErrorRate;
}

// 检测选项配置是否有用户自定义修改
function hasOptionsConfigChanges() {
    const defaultOptions = defaultOptionsConfig;
    
    // 检查所有行的选项配置
    for (let i = 0; i < rowCount; i++) {
        const options = getOptionsConfig(i);
        if (options.patternErrorRate5 !== defaultOptions.patternErrorRate5 ||
            options.patternErrorRate3 !== defaultOptions.patternErrorRate3 ||
            options.match !== defaultOptions.match) {
            return true;
        }
    }
    return false;
}

// 检测是否有任何配置修改
function hasAnyConfigChanges() {
    return hasGlobalConfigChanges() || hasOptionsConfigChanges();
}

// 更新按钮的修改状态指示器
// 更新全局配置按钮的修改状态指示器
function updateGlobalConfigButtonIndicator() {
    const globalConfigBtn = document.querySelector('.global-config-btn');
    
    if (globalConfigBtn) {
        if (hasGlobalConfigChanges()) {
            globalConfigBtn.classList.add('has-modifications');
            globalConfigBtn.setAttribute('data-has-changes', 'true');
        } else {
            globalConfigBtn.classList.remove('has-modifications');
            globalConfigBtn.setAttribute('data-has-changes', 'false');
        }
    }
}

// 更新显示代码和下载配置按钮的修改状态指示器
function updateCodeAndDownloadButtonsIndicators() {
    const showCodeBtn = document.querySelector('.show-code-btn');
    const downloadConfigBtn = document.querySelector('.download-config-btn');
    
    const hasChanges = hasAnyConfigChanges();
    
    // 更新显示代码按钮
    if (showCodeBtn) {
        if (hasChanges) {
            showCodeBtn.classList.add('has-modifications');
            showCodeBtn.setAttribute('data-has-changes', 'true');
        } else {
            showCodeBtn.classList.remove('has-modifications');
            showCodeBtn.setAttribute('data-has-changes', 'false');
        }
    }
    
    // 更新下载配置按钮
    if (downloadConfigBtn) {
        if (hasChanges) {
            downloadConfigBtn.classList.add('has-modifications');
            downloadConfigBtn.setAttribute('data-has-changes', 'true');
        } else {
            downloadConfigBtn.classList.remove('has-modifications');
            downloadConfigBtn.setAttribute('data-has-changes', 'false');
        }
    }
}

// 更新所有按钮的修改状态指示器（保留原函数名以兼容现有调用）
function updateButtonModificationIndicators() {
    updateGlobalConfigButtonIndicator();
    updateCodeAndDownloadButtonsIndicators();
    updateOptionsButtonsModificationIndicators();
}

// 更新选项按钮的修改状态指示器
function updateOptionsButtonsModificationIndicators() {
    const optionsButtons = document.querySelectorAll('.options-btn');
    
    optionsButtons.forEach((button, index) => {
        const options = getOptionsConfig(index);
        const defaultOptions = defaultOptionsConfig;
        const hasChanges = options.patternErrorRate5 !== defaultOptions.patternErrorRate5 ||
                          options.patternErrorRate3 !== defaultOptions.patternErrorRate3 ||
                          options.match !== defaultOptions.match;
        
        if (hasChanges) {
            button.classList.add('has-modifications');
            button.setAttribute('data-has-changes', 'true');
        } else {
            button.classList.remove('has-modifications');
            button.setAttribute('data-has-changes', 'false');
        }
    });
}

// 更新输入框样式类
function updateInputStyle(elementId, value) {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    // 移除现有的样式类
    element.classList.remove('default-value', 'user-input');
    
    // 根据是否为默认值添加相应的类
    if (isDefaultValue(elementId, value)) {
        element.classList.add('default-value');
    } else {
        element.classList.add('user-input');
    }
}

// 加载全局配置
function loadGlobalConfig() {
    const config = getGlobalConfig();
    document.getElementById('threads').value = config.threads;
    document.getElementById('minLength').value = config.minLength;
    document.getElementById('fusion').value = config.fusion;
    document.getElementById('fusionErrorRate').value = config.fusionErrorRate;
    document.getElementById('windowsLeft').value = config.windowsLeft;
    document.getElementById('windowsRight').value = config.windowsRight;
    document.getElementById('writeType').value = config.writeType;
    document.getElementById('pos').checked = config.pos;
    document.getElementById('shift').value = config.shift;
    document.getElementById('maxdist').value = config.maxdist;
    document.getElementById('idSep').value = config.idSep;
    document.getElementById('trimMode').value = config.trimMode;
    document.getElementById('num').value = config.num;
    
    // 设置fusion模式勾选状态
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    if (fusionCheckbox) {
        fusionCheckbox.checked = config.fusionModeEnabled || false;
    }
    
    // 更新所有输入框的样式
    updateInputStyle('threads', config.threads);
    updateInputStyle('minLength', config.minLength);
    updateInputStyle('fusion', config.fusion);
    updateInputStyle('fusionErrorRate', config.fusionErrorRate);
    updateInputStyle('windowsLeft', config.windowsLeft);
    updateInputStyle('windowsRight', config.windowsRight);
    updateInputStyle('writeType', config.writeType);
    updateInputStyle('pos', config.pos);
    updateInputStyle('fusionModeEnabled', config.fusionModeEnabled);
    updateInputStyle('shift', config.shift);
    updateInputStyle('maxdist', config.maxdist);
    updateInputStyle('idSep', config.idSep);
    updateInputStyle('trimMode', config.trimMode);
    updateInputStyle('num', config.num);
}

// 保存全局配置
function saveGlobalConfig() {
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    const fusionTextarea = document.getElementById('fusion');
    
    globalConfig = {
        threads: parseInt(document.getElementById('threads').value) || 20,
        minLength: parseInt(document.getElementById('minLength').value) || 100,
        fusion: fusionTextarea ? fusionTextarea.value.trim() : '',
        fusionErrorRate: parseFloat(document.getElementById('fusionErrorRate').value) || 0.2,
        windowsLeft: parseInt(document.getElementById('windowsLeft').value) || 400,
        windowsRight: parseInt(document.getElementById('windowsRight').value) || 400,
        writeType: document.getElementById('writeType').value,
        pos: document.getElementById('pos').checked,
        fusionModeEnabled: fusionCheckbox ? fusionCheckbox.checked : false,
        shift: parseInt(document.getElementById('shift').value) || 3,
        maxdist: parseInt(document.getElementById('maxdist').value) || 4,
        idSep: document.getElementById('idSep').value.trim() || '%',
        trimMode: parseInt(document.getElementById('trimMode').value) || 0,
        num: parseInt(document.getElementById('num').value) || 500000
    };
    
    // 保存到localStorage
    localStorage.setItem('readchopGlobalConfig', JSON.stringify(globalConfig));
    
    // console.log('全局配置已保存:', globalConfig);
}

// 获取全局配置
function getGlobalConfig() {
    const saved = localStorage.getItem('readchopGlobalConfig');
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            // console.error('解析全局配置失败:', e);
        }
    }
    return globalConfig;
}

// 重置全局配置
function resetGlobalConfig() {
    // 重置为默认值
    globalConfig = { ...defaultConfig };
    
    // 更新UI
    document.getElementById('threads').value = defaultConfig.threads;
    document.getElementById('minLength').value = defaultConfig.minLength;
    document.getElementById('fusion').value = defaultConfig.fusion;
    document.getElementById('fusionErrorRate').value = defaultConfig.fusionErrorRate;
    document.getElementById('windowsLeft').value = defaultConfig.windowsLeft;
    document.getElementById('windowsRight').value = defaultConfig.windowsRight;
    document.getElementById('writeType').value = defaultConfig.writeType;
    document.getElementById('pos').checked = defaultConfig.pos;
    document.getElementById('shift').value = defaultConfig.shift;
    document.getElementById('maxdist').value = defaultConfig.maxdist;
    document.getElementById('idSep').value = defaultConfig.idSep;
    document.getElementById('trimMode').value = defaultConfig.trimMode;
    document.getElementById('num').value = defaultConfig.num;
    
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    if (fusionCheckbox) {
        fusionCheckbox.checked = defaultConfig.fusionModeEnabled;
    }
    
    // 更新所有输入框的样式为默认值样式
    updateInputStyle('threads', defaultConfig.threads);
    updateInputStyle('minLength', defaultConfig.minLength);
    updateInputStyle('fusion', defaultConfig.fusion);
    updateInputStyle('fusionErrorRate', defaultConfig.fusionErrorRate);
    updateInputStyle('windowsLeft', defaultConfig.windowsLeft);
    updateInputStyle('windowsRight', defaultConfig.windowsRight);
    updateInputStyle('writeType', defaultConfig.writeType);
    updateInputStyle('pos', defaultConfig.pos);
    updateInputStyle('fusionModeEnabled', defaultConfig.fusionModeEnabled);
    updateInputStyle('shift', defaultConfig.shift);
    updateInputStyle('maxdist', defaultConfig.maxdist);
    updateInputStyle('idSep', defaultConfig.idSep);
    updateInputStyle('trimMode', defaultConfig.trimMode);
    updateInputStyle('num', defaultConfig.num);
    
    // 保存到localStorage
    localStorage.setItem('readchopGlobalConfig', JSON.stringify(globalConfig));
    
    // console.log('配置已重置为默认值');
    
    // 显示重置成功提示
    showResetSuccessToast();
}

// 获取当前选项配置的行索引
function getCurrentOptionsRowIndex() {
    const rowIndex = optionsModal.dataset.rowIndex;
    return rowIndex !== undefined ? parseInt(rowIndex) : -1;
}

// 重置选项配置
function resetOptionsConfig() {
    const currentRowIndex = getCurrentOptionsRowIndex();
    if (currentRowIndex === -1) return;
    
    // 重置为默认值
    optionsConfigs[currentRowIndex] = { ...defaultOptionsConfig };
    
    // 更新UI
    document.getElementById('patternErrorRate5').value = defaultOptionsConfig.patternErrorRate5;
    document.getElementById('patternErrorRate3').value = defaultOptionsConfig.patternErrorRate3;
    document.getElementById('match').value = defaultOptionsConfig.match;
    
    // 更新输入框样式为默认值样式
    updateOptionsInputStyle('patternErrorRate5', defaultOptionsConfig.patternErrorRate5);
    updateOptionsInputStyle('patternErrorRate3', defaultOptionsConfig.patternErrorRate3);
    updateOptionsInputStyle('match', defaultOptionsConfig.match);
    
    // 保存到localStorage
    localStorage.setItem('readchopOptionsConfigs', JSON.stringify(optionsConfigs));
    
    // console.log(`第${currentRowIndex + 1}行的选项配置已重置为默认值`);
    
    // 显示重置成功提示
    showResetSuccessToast();
}

// 显示重置成功提示
function showResetSuccessToast() {
    const toast = document.getElementById('resetSuccessToast');
    if (toast) {
        // 显示提示框
        toast.classList.add('show');
        
        // 3秒后自动隐藏
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// 显示删除警告提示
function showDeleteWarningToast() {
    const toast = document.getElementById('deleteWarningToast');
    if (toast) {
        // 显示提示框
        toast.classList.add('show');
        
        // 3秒后自动隐藏
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// 添加全局配置输入事件监听器
function addGlobalConfigEventListeners() {
    // 监听所有输入框的变化
    const inputElements = [
        'threads', 'minLength', 'fusion', 'fusionErrorRate', 
        'windowsLeft', 'windowsRight', 'writeType', 'pos', 'fusionModeEnabled',
        'shift', 'maxdist', 'idSep', 'trimMode', 'num'
    ];
    
    inputElements.forEach(elementId => {
        const element = document.getElementById(elementId);
        if (element) {
            // 移除之前的事件监听器（避免重复添加）
            element.removeEventListener('input', handleGlobalConfigInput);
            element.removeEventListener('blur', handleGlobalConfigInput);
            element.removeEventListener('change', handleGlobalConfigInput);
            
            // 添加新的事件监听器 - 改为失去焦点时处理
            if (elementId === 'pos' || elementId === 'fusionModeEnabled') {
                element.addEventListener('change', handleGlobalConfigInput);
            } else {
                element.addEventListener('blur', handleGlobalConfigInput);
            }
        }
    });
    
    // 添加滚动指示器控制
    addScrollIndicators();
}

// 添加滚动指示器控制
function addScrollIndicators() {
    const scrollContainer = document.querySelector('.config-scroll-container');
    if (!scrollContainer) return;
    
    function updateScrollIndicators() {
        const { scrollTop, scrollHeight, clientHeight } = scrollContainer;
        
        // 移除所有指示器类
        scrollContainer.classList.remove('scrollable-top', 'scrollable-bottom');
        
        // 检查是否可以向上滚动
        if (scrollTop > 0) {
            scrollContainer.classList.add('scrollable-top');
        }
        
        // 检查是否可以向下滚动
        if (scrollTop < scrollHeight - clientHeight - 1) {
            scrollContainer.classList.add('scrollable-bottom');
        }
    }
    
    // 监听滚动事件
    scrollContainer.addEventListener('scroll', updateScrollIndicators);
    
    // 监听窗口大小变化
    window.addEventListener('resize', updateScrollIndicators);
    
    // 初始检查
    updateScrollIndicators();
}

// 处理全局配置输入变化
function handleGlobalConfigInput(event) {
    const element = event.target;
    const elementId = element.id;
    let value;
    
    if (elementId === 'pos' || elementId === 'fusionModeEnabled') {
        value = element.checked;
    } else if (elementId === 'fusionErrorRate') {
        value = parseFloat(element.value) || 0;
    } else if (elementId === 'threads' || elementId === 'minLength') {
        value = parseInt(element.value) || 0;
    } else {
        value = element.value;
    }
    
    // 更新样式
    updateInputStyle(elementId, value);
    
    // 如果trim_mode发生变化，延迟更新剪刀显示
    if (elementId === 'trimMode') {
        setTimeout(() => {
            const configData = collectConfigData();
            // 保存全局配置和configData
            saveGlobalConfig();
            saveOptionsConfig();
            updateScissorsDisplay(configData);
        }, 100);
    }
    
    // 如果窗口大小参数发生变化，更新窗口大小标注
    if (elementId === 'windowsLeft' || elementId === 'windowsRight') {
        setTimeout(() => {
            updateWindowSizeLabels();
        }, 100);
    }
    
}

// 获取当前全局配置（供其他函数使用）
function getCurrentGlobalConfig() {
    return getGlobalConfig();
}

// Fusion模式相关函数
function initializeFusionMode() {
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    const globalConfig = getGlobalConfig();
    
    // 根据全局配置中的fusionModeEnabled字段设置勾选状态
    if (fusionCheckbox) {
        fusionCheckbox.checked = globalConfig.fusionModeEnabled || false;
    }
}

function handleFusionModeChange() {
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    const fusionTextarea = document.getElementById('fusion');
    
    if (!fusionCheckbox || !fusionTextarea) return;
    
    if (fusionCheckbox.checked) {
        // 开启fusion模式，如果fusion textarea为空，则使用barcode1的序列
        if (!fusionTextarea.value.trim()) {
            const barcode1Sequences = getBarcode1Sequences();
            if (barcode1Sequences.length > 0) {
                fusionTextarea.value = barcode1Sequences.join('\n');
                // console.log('Fusion模式已开启，使用Barcode1序列作为fusion pattern:', barcode1Sequences);
            }
        }
    } else {
        // 关闭fusion模式，清空fusion textarea
        fusionTextarea.value = '';
        // console.log('Fusion模式已关闭');
    }
    
    // 保存全局配置
    saveGlobalConfig();
}

function getBarcode1Sequences() {
    // 获取第一行（Barcode1）的5'和3'序列
    const firstRow = tableBody.querySelector('.config-row');
    if (!firstRow) return [];
    
    const seq5Input = firstRow.querySelector('textarea[data-type="5seq"]');
    const seq3Input = firstRow.querySelector('textarea[data-type="3seq"]');
    
    const sequences5 = seq5Input ? seq5Input.value.split('\n').filter(line => line.trim() !== '') : [];
    const sequences3 = seq3Input ? seq3Input.value.split('\n').filter(line => line.trim() !== '') : [];
    
    // 合并5'和3'序列作为fusion pattern
    return [...sequences5, ...sequences3];
}

// 监听配置变化，自动更新fusion pattern
function updateFusionPatternIfNeeded() {
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    const fusionTextarea = document.getElementById('fusion');
    
    if (fusionCheckbox && fusionCheckbox.checked && fusionTextarea) {
        // 如果fusion模式开启且fusion textarea为空，自动使用barcode1序列
        if (!fusionTextarea.value.trim()) {
            const barcode1Sequences = getBarcode1Sequences();
            if (barcode1Sequences.length > 0) {
                fusionTextarea.value = barcode1Sequences.join('\n');
                // console.log('自动更新fusion pattern为Barcode1序列:', barcode1Sequences);
            }
        }
    }
}


// ==================== 代码生成和显示功能 ====================

/**
 * 打开代码弹窗
 * 生成readchop运行代码并显示
 */
function openCodeModal() {
    const modal = document.getElementById('codeModal');
    const codeDisplay = document.getElementById('generatedCode');
    const configDescription = document.getElementById('configDescription');
    
    // 生成代码
    const generatedCode = generatereadchopCode();
    
    // 更新代码内容并应用语法高亮
    const codeElement = codeDisplay.querySelector('code');
    codeElement.textContent = generatedCode;
    
    // 应用Prism.js语法高亮
    if (typeof Prism !== 'undefined') {
        Prism.highlightElement(codeElement);
    }
    
    // 生成配置说明
    const configDesc = generateConfigDescription();
    configDescription.innerHTML = configDesc;
    
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// 关闭代码弹窗
function closeCodeModal() {
    const modal = document.getElementById('codeModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
}

/**
 * 生成readchop运行代码
 * 根据当前配置生成完整的readchop命令行
 * @returns {string} 生成的readchop命令
 */
function generatereadchopCode() {
    const globalConfig = getCurrentGlobalConfig();
    const configData = collectConfigData();
    
    // 默认值定义
    const defaults = {
        threads: 20,
        minLength: 100,
        windowsLeft: 400,
        windowsRight: 400,
        writeType: 'type',
        shift: 3,
        maxdist: 4,
        idSep: '%',
        trimMode: 0,
        num: 500000,
        pos: false,
        fusion: '',
        fusionErrorRate: 0.2
    };
    
    let params = [];
    
    // 检查并添加修改过的参数
    if (globalConfig.threads !== defaults.threads) {
        params.push(`--threads ${globalConfig.threads}`);
    }
    
    if (globalConfig.minLength !== defaults.minLength) {
        params.push(`--min-length ${globalConfig.minLength}`);
    }
    
    // 检查窗口大小参数，如果任一值不是默认值，则使用拼接格式
    if (globalConfig.windowsLeft !== defaults.windowsLeft || globalConfig.windowsRight !== defaults.windowsRight) {
        params.push(`--window-size ${globalConfig.windowsLeft},${globalConfig.windowsRight}`);
    }
    
    if (globalConfig.writeType !== defaults.writeType) {
        params.push(`--write-type ${globalConfig.writeType}`);
    }
    
    if (globalConfig.shift !== defaults.shift) {
        params.push(`--shift ${globalConfig.shift}`);
    }
    
    if (globalConfig.maxdist !== defaults.maxdist) {
        params.push(`--maxdist ${globalConfig.maxdist}`);
    }
    
    if (globalConfig.idSep !== defaults.idSep) {
        params.push(`--id_sep "${globalConfig.idSep}"`);
    }
    
    if (globalConfig.trimMode !== defaults.trimMode) {
        params.push(`--trim-mode ${globalConfig.trimMode}`);
    }
    
    if (globalConfig.num !== defaults.num) {
        params.push(`--num ${globalConfig.num}`);
    }
    
    if (globalConfig.pos !== defaults.pos) {
        params.push('--pos');
    }
    
    if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
        params.push(`-f "${globalConfig.fusion}"`);
        if (globalConfig.fusionErrorRate !== defaults.fusionErrorRate) {
            params.push(`--fe ${globalConfig.fusionErrorRate}`);
        }
    }
    
    // 添加barcode相关参数
    if (configData.length > 0) {
        // 生成barcode列表文件内容
        let barcodeContent = '';
        configData.forEach((config, index) => {
            const barcodeName = `Barcode${index + 1}`;
            const options = getOptionsConfig(index);
            
            // 5'序列
            if (config['5seq'] && config['5seq'].length > 0) {
                config['5seq'].forEach(seq => {
                    barcodeContent += `${barcodeName}\t5seq\t${seq}\n`;
                });
            }
            
            // 5'标签
            if (config['5tag'] && config['5tag'].length > 0) {
                config['5tag'].forEach(tag => {
                    barcodeContent += `${barcodeName}\t5tag\t${tag}\n`;
                });
            }
            
            // 3'序列
            if (config['3seq'] && config['3seq'].length > 0) {
                config['3seq'].forEach(seq => {
                    barcodeContent += `${barcodeName}\t3seq\t${seq}\n`;
                });
            }
            
            // 3'标签
            if (config['3tag'] && config['3tag'].length > 0) {
                config['3tag'].forEach(tag => {
                    barcodeContent += `${barcodeName}\t3tag\t${tag}\n`;
                });
            }
        });

        // 根据optionsConfigs的行数生成match和pattern-error-rate参数
        const defaultOptions = { patternErrorRate5: 0.2, patternErrorRate3: 0.2, match: 'single' };
        let matchValues = [];
        let patternErrorRateValues = [];
        
        // 为每一行生成对应的值
        for (let i = 0; i < configData.length; i++) {
            const options = getOptionsConfig(i);
            matchValues.push(options.match);
            // 合并5'端和3'端错误率
            patternErrorRateValues.push(`${options.patternErrorRate5},${options.patternErrorRate3}`);
        }
        
        // 检查是否有非默认值
        let hasCustomMatch = matchValues.some(value => value !== defaultOptions.match);
        let hasCustomPatternErrorRate = patternErrorRateValues.some(value => value !== `${defaultOptions.patternErrorRate5},${defaultOptions.patternErrorRate3}`);
        
        // 添加match参数（逗号分隔）
        if (hasCustomMatch) {
            params.push(`--match ${matchValues.join(',')}`);
        }
        
        // 添加pattern-error-rate参数（空格分隔）
        if (hasCustomPatternErrorRate) {
            params.push(`-e ${patternErrorRateValues.join(' ')}`);
        }
    }
    
    // 添加fusion参数（如果有fusion模式）
    if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
        params.push(`-f fusion.list`);
    }
    
    // 构建最终命令，每个参数换行显示
    let commandLines = ['readchop'];
    
    // 添加修改过的参数
    if (params.length > 0) {
        commandLines.push(...params);
    }
    
    // 添加输入输出参数
    commandLines.push('-i input.fq.gz');
    
    // -d pattern.db 参数是必备的
    commandLines.push('-d pattern.db');
    
    // 根据optionsConfigs的行数生成-p参数
    if (configData.length > 0) {
        let barcodeFiles = [];
        for (let i = 1; i <= configData.length; i++) {
            barcodeFiles.push(`barcode${i}.list`);
        }
        commandLines.push(`-p ${barcodeFiles.join(' ')}`);
    }
    
    commandLines.push('-o outdir');
    
    // 用换行符连接所有参数
    return commandLines.join(' \\\n  ');
}

// 生成配置说明
function generateConfigDescription() {
    const globalConfig = getCurrentGlobalConfig();
    const configData = collectConfigData();
    
    // 默认值定义
    const defaults = {
        threads: 20,
        minLength: 100,
        windowsLeft: 400,
        windowsRight: 400,
        writeType: 'type',
        shift: 3,
        maxdist: 4,
        idSep: '%',
        trimMode: 0,
        num: 500000,
        pos: false,
        fusion: '',
        fusionErrorRate: 0.2
    };
    
    let html = '';
    let hasCustomConfig = false;
    
    // 检查是否有自定义的全局配置
    if (globalConfig.threads !== defaults.threads ||
        globalConfig.minLength !== defaults.minLength ||
        globalConfig.windowsLeft !== defaults.windowsLeft ||
        globalConfig.windowsRight !== defaults.windowsRight ||
        globalConfig.writeType !== defaults.writeType ||
        globalConfig.shift !== defaults.shift ||
        globalConfig.maxdist !== defaults.maxdist ||
        globalConfig.idSep !== defaults.idSep ||
        globalConfig.trimMode !== defaults.trimMode ||
        globalConfig.num !== defaults.num ||
        globalConfig.pos !== defaults.pos ||
        (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) ||
        globalConfig.fusionErrorRate !== defaults.fusionErrorRate) {
        
        hasCustomConfig = true;
        html += '<h4>全局参数配置:</h4><ul>';
        
        if (globalConfig.threads !== defaults.threads) {
            html += '<li><strong>线程数:</strong> ' + globalConfig.threads + '</li>';
        }
        if (globalConfig.minLength !== defaults.minLength) {
            html += '<li><strong>过滤最小长度:</strong> ' + globalConfig.minLength + '</li>';
        }
        if (globalConfig.windowsLeft !== defaults.windowsLeft || globalConfig.windowsRight !== defaults.windowsRight) {
            html += '<li><strong>检测窗口大小:</strong> ' + globalConfig.windowsLeft + ',' + globalConfig.windowsRight + '</li>';
        }
        if (globalConfig.writeType !== defaults.writeType) {
            html += '<li><strong>写入类型:</strong> ' + globalConfig.writeType + '</li>';
        }
        if (globalConfig.shift !== defaults.shift) {
            html += '<li><strong>多重拆分位移值:</strong> ' + globalConfig.shift + '</li>';
        }
        if (globalConfig.maxdist !== defaults.maxdist) {
            html += '<li><strong>最大差异距离:</strong> ' + globalConfig.maxdist + '</li>';
        }
        if (globalConfig.idSep !== defaults.idSep) {
            html += '<li><strong>readID分隔符:</strong> <code>' + globalConfig.idSep + '</code></li>';
        }
        if (globalConfig.trimMode !== defaults.trimMode) {
            html += '<li><strong>序列修剪模式(trim-mode):</strong> ' + globalConfig.trimMode + '</li>';
        }
        if (globalConfig.num !== defaults.num) {
            html += '<li><strong>日志输出数量:</strong> ' + globalConfig.num + '</li>';
        }
        if (globalConfig.pos !== defaults.pos) {
            html += '<li><strong>多重拆分位置检测:</strong> ' + (globalConfig.pos ? '启用' : '禁用') + '</li>';
        }
        if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
            html += '<li><strong>Fusion模式:</strong> 启用</li>';
            if (globalConfig.fusionErrorRate !== defaults.fusionErrorRate) {
                html += '<li><strong>Fusion错误率:</strong> ' + globalConfig.fusionErrorRate + '</li>';
            }
        }
        
        html += '</ul>';
    }
    
    // Barcode配置说明
    if (configData.length > 0) {
        if (hasCustomConfig) {
            html += '<h4>Barcode配置:</h4>';
        } else {
            html += '<h4>Barcode配置:</h4>';
        }
        html += '<ul>';
        
        // 生成选项配置参数列表
        const defaultOptions = { patternErrorRate5: 0.2, patternErrorRate3: 0.2, match: 'single' };
        let matchValues = [];
        let patternErrorRateValues = [];
        
        // 为每一行生成对应的值
        for (let i = 0; i < configData.length; i++) {
            const options = getOptionsConfig(i);
            matchValues.push(options.match);
            // 合并5'端和3'端错误率
            patternErrorRateValues.push(`${options.patternErrorRate5},${options.patternErrorRate3}`);
        }
        
        // 检查是否有非默认值
        let hasCustomMatch = matchValues.some(value => value !== defaultOptions.match);
        let hasCustomPatternErrorRate = patternErrorRateValues.some(value => value !== `${defaultOptions.patternErrorRate5},${defaultOptions.patternErrorRate3}`);
        
        // 显示每个Barcode的选项配置参数
        configData.forEach((config, index) => {
            const barcodeName = `Barcode${index + 1}`;
            const options = config.options || {};
            const defaultOptions = defaultOptionsConfig;
            
            // 检查是否有自定义选项配置
            const hasCustomOptions = options.patternErrorRate5 !== defaultOptions.patternErrorRate5 ||
                                   options.patternErrorRate3 !== defaultOptions.patternErrorRate3 ||
                                   options.match !== defaultOptions.match;
            
            if (hasCustomOptions) {
                html += `<li><strong>${barcodeName} 选项配置:</strong><ul>`;
                
                if (options.patternErrorRate5 !== defaultOptions.patternErrorRate5) {
                    html += `<li>5'端错误率: ${options.patternErrorRate5}</li>`;
                }
                if (options.patternErrorRate3 !== defaultOptions.patternErrorRate3) {
                    html += `<li>3'端错误率: ${options.patternErrorRate3}</li>`;
                }
                if (options.match !== defaultOptions.match) {
                    html += `<li>匹配模式: ${options.match}</li>`;
                }
                
                html += '</ul></li>';
            }
        });
        html += '</ul>';
    }
    
    // 如果没有自定义配置，显示提示信息
    if (!hasCustomConfig && configData.length === 0) {
        html = '<p style="color: #666; font-style: italic;">当前使用默认配置，所有参数均为系统默认值。</p>';
    } else if (!hasCustomConfig && configData.length > 0) {
        // 只有barcode配置，没有全局自定义配置
        html = '<p style="color: #666; font-style: italic; margin-bottom: 15px;">全局参数使用默认配置。</p>' + html;
    }
    
    return html;
}


// 复制代码到剪贴板
function copyCode() {
    const codeDisplay = document.getElementById('generatedCode');
    const codeElement = codeDisplay.querySelector('code');
    const code = codeElement ? codeElement.textContent : codeDisplay.textContent;
    
    // 使用现代剪贴板API
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(code).then(() => {
            showCopySuccessToast();
        }).catch(err => {
            // console.error('复制失败:', err);
            fallbackCopyTextToClipboard(code);
        });
    } else {
        // 降级方案
        fallbackCopyTextToClipboard(code);
    }
}

// 降级复制方案
function fallbackCopyTextToClipboard(text) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    
    // 避免滚动到底部
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showCopySuccessToast();
        } else {
            alert('复制失败，请手动复制代码');
        }
    } catch (err) {
        // console.error('降级复制失败:', err);
        alert('复制失败，请手动复制代码');
    }
    
    document.body.removeChild(textArea);
}

// 显示复制成功提示
function showCopySuccessToast() {
    const toast = document.getElementById('copySuccessToast');
    if (toast) {
        // 显示提示框
        toast.classList.add('show');
        
        // 3秒后自动隐藏
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// 下载配置文件
function downloadConfig() {
    const globalConfig = getCurrentGlobalConfig();
    const configData = collectConfigData();
    
    try {
        // 生成三种配置文件
        const files = generateConfigFiles(configData, globalConfig);
        
        // 创建ZIP文件
        createZipAndDownload(files);
        
        // 显示下载成功提示
        showDownloadSuccessToast();
    } catch (error) {
        // console.error('生成配置文件失败:', error);
        alert('生成配置文件失败，请检查配置是否正确');
    }
}

// 生成三种配置文件
function generateConfigFiles(configData, globalConfig) {
    const files = [];
    
    // 1. 生成 pattern.db 文件
    const patternDbContent = generatePatternDb(configData);
    files.push({
        name: 'pattern.db',
        content: patternDbContent
    });
    
    // 2. 生成 barcodeX.list 文件
    const barcodeFiles = generateBarcodeFiles(configData);
    files.push(...barcodeFiles);
    
    // 3. 生成 fusion.list 文件（如果fusion模式开启）
    if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
        const fusionContent = generateFusionList(configData);
        files.push({
            name: 'fusion.list',
            content: fusionContent
        });
    }
    
    return files;
}

// 生成 pattern.db 文件内容
function generatePatternDb(configData) {
    let content = '';
    
    configData.forEach((config, index) => {
        // 添加5'标签和序列
        if (config['5tag'] && config['5seq'] && config['5tag'].length === config['5seq'].length) {
            for (let i = 0; i < config['5tag'].length; i++) {
                content += `${config['5tag'][i]}\t${config['5seq'][i]}\n`;
            }
        }
        
        // 添加3'标签和序列
        if (config['3tag'] && config['3seq'] && config['3tag'].length === config['3seq'].length) {
            for (let i = 0; i < config['3tag'].length; i++) {
                content += `${config['3tag'][i]}\t${config['3seq'][i]}\n`;
            }
        }
    });
    
    return content;
}

// 生成 barcodeX.list 文件内容
function generateBarcodeFiles(configData) {
    const files = [];
    
    configData.forEach((config, index) => {
        const barcodeNumber = index + 1;
        let content = '#barcode_F\tbarcode_R\ttype\n';
        
        // 确保5'标签和3'标签数量一致
        const tag5List = config['5tag'] || [];
        const tag3List = config['3tag'] || [];
        const minLength = Math.min(tag5List.length, tag3List.length);
        
        for (let i = 0; i < minLength; i++) {
            const barcodeF = tag5List[i];
            const barcodeR = tag3List[i];
            const type = `${barcodeF}_${barcodeR}`;
            content += `${barcodeF}\t${barcodeR}\t${type}\n`;
        }
        
        files.push({
            name: `barcode${barcodeNumber}.list`,
            content: content
        });
    });
    
    return files;
}

// 生成 fusion.list 文件内容
function generateFusionList(configData) {
    // fusion.list的内容为barcode1.list的内容
    if (configData.length > 0) {
        const barcode1Content = generateBarcodeFiles([configData[0]])[0].content;
        return barcode1Content;
    }
    return '';
}

// 创建ZIP文件并下载
function createZipAndDownload(files) {
    // 检查JSZip库是否已加载
    if (typeof JSZip === 'undefined') {
        alert('ZIP库未加载，请刷新页面后重试');
        return;
    }
    
    // 使用JSZip创建ZIP文件
    const zip = new JSZip();
    
    files.forEach(file => {
        zip.file(file.name, file.content);
    });
    
    zip.generateAsync({ type: 'blob' }).then(function(content) {
        // 创建下载链接
        const link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = `readchop-config-${new Date().toISOString().split('T')[0]}.zip`;
        
        // 触发下载
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }).catch(function(error) {
        // console.error('创建ZIP文件失败:', error);
        alert('创建ZIP文件失败，请重试');
    });
}

// 显示下载成功提示
function showDownloadSuccessToast() {
    // 创建临时提示框
    const toast = document.createElement('div');
    toast.className = 'copy-success-toast';
    toast.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">✓</span>
            <span class="toast-message">配置文件ZIP包下载成功！包含pattern.db、barcodeX.list等文件</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // 显示提示框
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // 3秒后自动隐藏并移除
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 400);
    }, 3000);
}

// 处理箭头按钮点击事件
function handleArrowClick(button) {
    const row = button.closest('tr');
    const rowIndex = Array.from(tableBody.children).indexOf(row);
    
    // 获取当前行的5tag、5seq、3tag、3seq输入框
    const tag5Input = row.querySelector('textarea[data-type="5tag"]');
    const seq5Input = row.querySelector('textarea[data-type="5seq"]');
    const tag3Input = row.querySelector('textarea[data-type="3tag"]');
    const seq3Input = row.querySelector('textarea[data-type="3seq"]');
    
    let hasContent = false;
    
    // 处理5seq到3seq的原样拷贝填充
    if (seq5Input && seq3Input) {
        const seq5Content = seq5Input.value.trim();
        if (seq5Content) {
            seq3Input.value = seq5Content;
            seq3Input.dispatchEvent(new Event('input', { bubbles: true }));
            hasContent = true;
            // console.log(`已将第 ${rowIndex + 1} 行的5seq内容原样拷贝到3seq`);
        }
    }
    
    // 处理5tag到3tag的原样拷贝填充
    if (tag5Input && tag3Input) {
        const tag5Content = tag5Input.value.trim();
        if (tag5Content) {
            tag3Input.value = tag5Content;
            tag3Input.dispatchEvent(new Event('input', { bubbles: true }));
            hasContent = true;
            // console.log(`已将第 ${rowIndex + 1} 行的5tag内容原样拷贝到3tag`);
        }
    }
    if (hasContent) {
        // 显示成功提示
        showArrowCopySuccessToast();
    } else {
        // 如果5tag和5seq都为空，显示提示
        showArrowEmptyToast();
    }
}

// 获取DNA序列的反向互补序列
function getReverseComplement(sequence) {
    // 将输入按行分割，过滤空行
    const lines = sequence.split('\n').filter(line => line.trim() !== '');
    
    // 处理每一行
    const processedLines = lines.map(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return '';
        
        // 转换为大写
        let upperLine = trimmedLine.toUpperCase();
        
        // 进行反向互补转换
        let reverseComplement = '';
        for (let i = upperLine.length - 1; i >= 0; i--) {
            const char = upperLine[i];
            switch (char) {
                case 'A':
                    reverseComplement += 'T';
                    break;
                case 'T':
                    reverseComplement += 'A';
                    break;
                case 'G':
                    reverseComplement += 'C';
                    break;
                case 'C':
                    reverseComplement += 'G';
                    break;
                default:
                    reverseComplement += char; // 保持非DNA字符不变
            }
        }
        
        return reverseComplement;
    });
    
    // 重新组合为多行字符串
    return processedLines.join('\n');
}

// 获取添加Rev-前缀的标签
function getRevTag(tagContent) {
    // 将输入按行分割，过滤空行
    const lines = tagContent.split('\n').filter(line => line.trim() !== '');
    
    // 处理每一行
    const processedLines = lines.map(line => {
        const trimmedLine = line.trim();
        if (!trimmedLine) return '';
        
        // 为每一行添加Rev-前缀
        return 'Rev-' + trimmedLine;
    });
    
    // 重新组合为多行字符串
    return processedLines.join('\n');
}

// 显示箭头复制成功提示
function showArrowCopySuccessToast() {
    const toast = document.createElement('div');
    toast.className = 'copy-success-toast';
    toast.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">✓</span>
            <span class="toast-message">3'端barcode拷贝完成！</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // 显示提示框
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // 2秒后自动隐藏并移除
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 400);
    }, 2000);
}

// 显示箭头空内容提示
function showArrowEmptyToast() {
    const toast = document.createElement('div');
    toast.className = 'delete-warning-toast';
    toast.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">⚠</span>
            <span class="toast-message">5'标签内容为空，无法复制！</span>
        </div>
    `;
    
    document.body.appendChild(toast);
    
    // 显示提示框
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // 2秒后自动隐藏并移除
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 400);
    }, 2000);
}
