
// 全局变量
let rowCount = 1;
const maxRows = 3;

// DOM 元素
const tableBody = document.getElementById('tableBody');
const addRowBtn = document.getElementById('addRowBtn');
const leftTagContent = document.getElementById('leftTagContent');
const rightTagContent = document.getElementById('rightTagContent');
const leftPattern = document.getElementById('leftPattern');
const rightPattern = document.getElementById('rightPattern');
const optionsModal = document.getElementById('optionsModal');

// Barcode框元素
const leftBarcode = document.querySelector('.left-barcode .barcode-label');
const rightBarcode = document.querySelector('.right-barcode .barcode-label');
const barcode2LeftBox = document.querySelector('.barcode2-left');
const barcode2RightBox = document.querySelector('.barcode2-right');
const barcode3LeftBox = document.querySelector('.barcode3-left');
const barcode3RightBox = document.querySelector('.barcode3-right');
const barcode2LeftLabel = document.querySelector('.barcode2-left .barcode-label');
const barcode2RightLabel = document.querySelector('.barcode2-right .barcode-label');
const barcode3LeftLabel = document.querySelector('.barcode3-left .barcode-label');
const barcode3RightLabel = document.querySelector('.barcode3-right .barcode-label');

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    updateAddButtonState();
    setupEventListeners();
    // 初始化时更新barcode显示
    refreshDiagram();
    // 初始化fusion模式
    initializeFusionMode();
    // 初始化选项配置
    initializeOptionsConfigs();
});

// 设置事件监听器
function setupEventListeners() {
    addRowBtn.addEventListener('click', addNewRow);
    
    // 监听输入框变化
    tableBody.addEventListener('input', function(e) {
        if (e.target.classList.contains('seq-input') || e.target.classList.contains('tag-input')) {
            validateInput(e.target);
            // 如果fusion模式开启，自动更新fusion pattern
            updateFusionPatternIfNeeded();
            // 延迟更新剪刀显示，确保所有数据保存完成后再执行
            setTimeout(() => {
                const configData = collectConfigData();
                updateScissorsDisplay(configData);
            }, 100);
        }
    });
    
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
    
    // 添加删除动画
    row.style.transition = 'all 0.3s ease';
    row.style.opacity = '0';
    row.style.transform = 'translateX(-100%)';
    
    setTimeout(() => {
        row.remove();
        rowCount--;
        updateAddButtonState();
        // 更新barcode框的显示状态
        updateBarcodeVisibility(rowCount);
    }, 300);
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

// 刷新示意图
function refreshDiagram() {
    const configData = collectConfigData();
    updateSequenceDisplay(configData);

    updateScissorsDisplay(configData);
    // 添加刷新动画
    refreshBtn.style.transform = 'scale(0.95)';
    setTimeout(() => {
        refreshBtn.style.transform = 'scale(1)';
    }, 150);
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
            const value = input.value.trim();
            // 将多行文本转换为数组，过滤空行
            data[type] = value ? value.split('\n').filter(line => line.trim()) : [];
        });
        
        // 添加选项配置
        data.options = getOptionsConfig(index);
        
        configData.push(data);
    });
    
    return configData;
}

// 更新reads结构显示
function updateSequenceDisplay(configData) {
    // 收集所有5'和3'标签（显示第一个标签）
    const tags5 = configData.map(item => item['5tag']).filter(tag => tag.length > 0);
    const tags3 = configData.map(item => item['3tag']).filter(tag => tag.length > 0);
    
    // 收集所有5'和3'序列（用于pattern显示）
    const sequences5 = configData.map(item => item['5seq']).filter(seq => seq.length > 0);
    const sequences3 = configData.map(item => item['3seq']).filter(seq => seq.length > 0);
    
    // 延迟更新剪刀显示，确保所有数据保存完成后再执行
    updateScissorsDisplay(configData);
    
    // 更新左侧Tag显示（显示第一个5'标签）
    if (tags5.length > 0) {
        leftTagContent.textContent = tags5[0][0];
        leftTagContent.style.background = '#dbeafe';
        leftTagContent.style.borderColor = '#3b82f6';
    } else {
        leftTagContent.textContent = '-';
        leftTagContent.style.background = '#f1f5f9';
        leftTagContent.style.borderColor = '#e2e8f0';
    }
    
    // 更新右侧Tag显示（显示第一个3'标签）
    if (tags3.length > 0) {
        rightTagContent.textContent = tags3[0][0];
        rightTagContent.style.background = '#dbeafe';
        rightTagContent.style.borderColor = '#3b82f6';
    } else {
        rightTagContent.textContent = '-';
        rightTagContent.style.background = '#f1f5f9';
        rightTagContent.style.borderColor = '#e2e8f0';
    }
    
    // 更新左侧Pattern显示（显示第一个5'序列）
    if (sequences5.length > 0) {
        leftPattern.textContent = sequences5[0][0].substring(0, 8) + (sequences5[0][0].length > 8 ? '...' : '');
    } else {
        leftPattern.textContent = 'pattern1';
    }
    
    // 更新右侧Pattern显示（显示第一个3'序列）
    if (sequences3.length > 0) {
        rightPattern.textContent = sequences3[0][0].substring(0, 8) + (sequences3[0][0].length > 8 ? '...' : '');
    } else {
        rightPattern.textContent = 'pattern1';
    }
    
    // 更新Barcode框显示
    updateBarcodeDisplay(sequences5, sequences3);
    
    // 根据配置行数显示/隐藏barcode2和barcode3
    updateBarcodeVisibility(configData.length);
    
    // 添加更新动画
    leftTagContent.style.transform = 'scale(1.05)';
    rightTagContent.style.transform = 'scale(1.05)';
    leftPattern.style.transform = 'scale(1.05)';
    rightPattern.style.transform = 'scale(1.05)';
    
    setTimeout(() => {
        leftTagContent.style.transform = 'scale(1)';
        rightTagContent.style.transform = 'scale(1)';
        leftPattern.style.transform = 'scale(1)';
        rightPattern.style.transform = 'scale(1)';
    }, 200);
    
    // 在控制台输出配置信息（用于调试）
    console.log('当前配置:', {
        sequences5,
        tags5,
        sequences3,
        tags3,
        totalRows: configData.length,
        leftTag: tags5[0] || '-',
        rightTag: tags3[0] || '-',
        leftPattern: sequences5[0] || 'pattern1',
        rightPattern: sequences3[0] || 'pattern1'
    });
}

// 更新剪刀显示
function updateScissorsDisplay(configData) {
    console.log('🔄 开始执行剪刀显示更新，更新config...');
    saveGlobalConfig();
    // 获取全局配置中的trim_n值

    const globalConfig = getCurrentGlobalConfig();
    const trimN = globalConfig.trimN || 0;
    
    // 计算barcode数量
    const barcodeCount = configData.length;
    
    // 计算剪刀位置
    // 左侧剪刀位置：barcode数量 - trim_n + 1
    const leftScissorsPosition = barcodeCount + 1 - trimN;
    // 右侧剪刀位置：8 - barcode数量 + trim_n
    const rightScissorsPosition = 8 - barcodeCount + trimN;
    
    // 输出关键信息到控制台
    console.log('=== 剪刀显示更新（延迟执行） ===');
    console.log('配置数据:', configData);
    console.log('全局配置:', globalConfig);
    console.log('剪刀位置计算:', {
        barcodeCount,
        trimN,
        leftScissorsPosition,
        rightScissorsPosition,
        计算公式: {
            左侧: `barcode数量(${barcodeCount}) - trim_n(${trimN}) = ${leftScissorsPosition}`,
            右侧: `8 - barcode数量(${barcodeCount}) + trim_n(${trimN}) = ${rightScissorsPosition}`
        }
    });
    
    // 验证计算结果
    if (leftScissorsPosition < 1 || leftScissorsPosition > 8) {
        console.warn(`⚠️ 左侧剪刀位置超出范围: ${leftScissorsPosition} (应在1-8之间)`);
    }
    if (rightScissorsPosition < 1 || rightScissorsPosition > 8) {
        console.warn(`⚠️ 右侧剪刀位置超出范围: ${rightScissorsPosition} (应在1-8之间)`);
    }
    
    // 隐藏所有剪刀
    console.log('隐藏所有剪刀元素...');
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
            console.log(`✅ 显示左侧剪刀位置: ${leftScissorsPosition}`);
        } else {
            console.error(`❌ 找不到左侧剪刀元素: .scissors-${leftScissorsPosition}`);
        }
    }
    
    if (rightScissorsPosition >= 1 && rightScissorsPosition <= 8) {
        const rightScissorsElement = document.querySelector(`.scissors-${rightScissorsPosition}`);
        if (rightScissorsElement) {
            rightScissorsElement.style.display = 'block';
            console.log(`✅ 显示右侧剪刀位置: ${rightScissorsPosition}`);
        } else {
            console.error(`❌ 找不到右侧剪刀元素: .scissors-${rightScissorsPosition}`);
        }
    }
    
    console.log('=== 剪刀显示更新完成 ===');
}

// 更新Barcode框显示
function updateBarcodeDisplay(sequences5, sequences3) {
    // 更新左侧Barcode（基于5'序列）
    if (sequences5.length > 0) {
        const barcode5 = generateBarcodeFromSequence(sequences5[0][0]);
        leftBarcode.textContent = barcode5;
    } else {
        leftBarcode.textContent = 'BC1';
    }
    
    // 更新右侧Barcode（基于3'序列）
    if (sequences3.length > 0) {
        const barcode3 = generateBarcodeFromSequence(sequences3[0][0]);
        rightBarcode.textContent = barcode3;
    } else {
        rightBarcode.textContent = 'BC2';
    }
    
    // 更新左侧Barcode2（基于第二行5'序列）
    if (sequences5.length > 1) {
        const barcode2 = generateBarcodeFromSequence(sequences5[1][0]);
        barcode2LeftLabel.textContent = barcode2;
    } else {
        barcode2LeftLabel.textContent = 'BC2';
    }
    
    // 更新右侧Barcode2（基于第二行3'序列）
    if (sequences3.length > 1) {
        const barcode2 = generateBarcodeFromSequence(sequences3[1][0]);
        barcode2RightLabel.textContent = barcode2;
    } else {
        barcode2RightLabel.textContent = 'BC2';
    }
    
    // 更新左侧Barcode3（基于第三行5'序列）
    if (sequences5.length > 2) {
        const barcode3 = generateBarcodeFromSequence(sequences5[2][0]);
        barcode3LeftLabel.textContent = barcode3;
    } else {
        barcode3LeftLabel.textContent = 'BC3';
    }
    
    // 更新右侧Barcode3（基于第三行3'序列）
    if (sequences3.length > 2) {
        const barcode3 = generateBarcodeFromSequence(sequences3[2][0]);
        barcode3RightLabel.textContent = barcode3;
    } else {
        barcode3RightLabel.textContent = 'BC3';
    }
    
    // 添加Barcode更新动画
    leftBarcode.style.transform = 'scale(1.1)';
    rightBarcode.style.transform = 'scale(1.1)';
    if (barcode2LeftBox.style.display !== 'none') {
        barcode2LeftLabel.style.transform = 'scale(1.1)';
        barcode2RightLabel.style.transform = 'scale(1.1)';
    }
    if (barcode3LeftBox.style.display !== 'none') {
        barcode3LeftLabel.style.transform = 'scale(1.1)';
        barcode3RightLabel.style.transform = 'scale(1.1)';
    }
    
    setTimeout(() => {
        leftBarcode.style.transform = 'scale(1)';
        rightBarcode.style.transform = 'scale(1)';
        barcode2LeftLabel.style.transform = 'scale(1)';
        barcode2RightLabel.style.transform = 'scale(1)';
        barcode3LeftLabel.style.transform = 'scale(1)';
        barcode3RightLabel.style.transform = 'scale(1)';
    }, 200);
}

// 根据配置行数显示/隐藏barcode2和barcode3
function updateBarcodeVisibility(rowCount) {
    console.log('updateBarcodeVisibility called with rowCount:', rowCount);
    
    // 第二行存在则显示barcode2（左右成对）
    if (rowCount >= 2) {
        console.log('Showing barcode2 boxes');
        barcode2LeftBox.style.display = 'flex';
        barcode2RightBox.style.display = 'flex';
    } else {
        console.log('Hiding barcode2 boxes');
        barcode2LeftBox.style.display = 'none';
        barcode2RightBox.style.display = 'none';
    }
    
    // 第三行存在则显示barcode3（左右成对）
    if (rowCount >= 3) {
        console.log('Showing barcode3 boxes');
        barcode3LeftBox.style.display = 'flex';
        barcode3RightBox.style.display = 'flex';
    } else {
        console.log('Hiding barcode3 boxes');
        barcode3LeftBox.style.display = 'none';
        barcode3RightBox.style.display = 'none';
    }
}

// 从序列生成Barcode标识
function generateBarcodeFromSequence(sequence) {
    if (!sequence || sequence.length === 0) {
        return 'BC';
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
    
    console.log(`打开第 ${rowIndex + 1} 行的选项弹窗`);
    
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
}

// 选项配置数据管理
let optionsConfigs = {};

// 默认选项配置
const defaultOptionsConfig = {
    patternErrate5: 0.2,
    patternErrate3: 0.2,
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
    const patternErrate5Input = document.getElementById('patternErrate5');
    const patternErrate3Input = document.getElementById('patternErrate3');
    const matchSelect = document.getElementById('match');
    
    if (patternErrate5Input) {
        patternErrate5Input.value = config.patternErrate5;
        updateOptionsInputStyle('patternErrate5', config.patternErrate5);
    }
    
    if (patternErrate3Input) {
        patternErrate3Input.value = config.patternErrate3;
        updateOptionsInputStyle('patternErrate3', config.patternErrate3);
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
    const patternErrate5Input = document.getElementById('patternErrate5');
    const patternErrate3Input = document.getElementById('patternErrate3');
    const matchSelect = document.getElementById('match');
    
    if (patternErrate5Input && patternErrate3Input && matchSelect) {
        const patternErrate5Value = parseFloat(patternErrate5Input.value);
        const patternErrate3Value = parseFloat(patternErrate3Input.value);
        
        // 验证错误率值
        if (!validateErrorRate(patternErrate5Value)) {
            alert('5\'端错误率格式错误！请输入0-1之间的数值');
            patternErrate5Input.focus();
            return false;
        }
        
        if (!validateErrorRate(patternErrate3Value)) {
            alert('3\'端错误率格式错误！请输入0-1之间的数值');
            patternErrate3Input.focus();
            return false;
        }
        
        optionsConfigs[rowIndex] = {
            patternErrate5: patternErrate5Value,
            patternErrate3: patternErrate3Value,
            match: matchSelect.value
        };
        
        // 保存到localStorage
        localStorage.setItem('jasperOptionsConfigs', JSON.stringify(optionsConfigs));
        
        console.log(`已保存第 ${rowIndex + 1} 行的选项配置:`, optionsConfigs[rowIndex]);
        return true;
    }
    return false;
}

// 检测选项值是否为默认值
function isOptionsDefaultValue(elementId, value) {
    const defaultValue = defaultOptionsConfig[elementId];
    if (elementId === 'patternErrate5' || elementId === 'patternErrate3') {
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
    const patternErrate5Input = document.getElementById('patternErrate5');
    const patternErrate3Input = document.getElementById('patternErrate3');
    const matchSelect = document.getElementById('match');
    
    if (patternErrate5Input) {
        patternErrate5Input.removeEventListener('input', handleOptionsInput);
        patternErrate5Input.addEventListener('input', handleOptionsInput);
    }
    
    if (patternErrate3Input) {
        patternErrate3Input.removeEventListener('input', handleOptionsInput);
        patternErrate3Input.addEventListener('input', handleOptionsInput);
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
    
    // 对于错误率输入框，进行实时格式验证
    if (elementId === 'patternErrate5' || elementId === 'patternErrate3') {
        const numValue = parseFloat(value);
        
        // 如果输入不为空且格式不正确，添加错误样式
        if (value && !validateErrorRate(numValue)) {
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
    const saved = localStorage.getItem('jasperOptionsConfigs');
    if (saved) {
        try {
            optionsConfigs = JSON.parse(saved);
        } catch (e) {
            console.error('解析选项配置失败:', e);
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
    const value = input.value.trim();
    const type = input.dataset.type;
    
    // 序列输入验证（只允许ATCG字母）
    if (type.includes('seq') && value) {
        const lines = value.split('\n').filter(line => line.trim());
        let allValid = true;
        
        for (let line of lines) {
            const validChars = /^[ATCG]*$/i;
            if (!validChars.test(line.trim())) {
                allValid = false;
                break;
            }
        }
        
        if (!allValid) {
            input.style.borderColor = '#ef4444';
            input.title = '序列只能包含 A, T, C, G 字母，每行一个序列';
            return false;
        } else {
            input.style.borderColor = '#e2e8f0';
            input.title = '';
        }
    }
    
    // 标签输入验证（不允许特殊字符）
    if (type.includes('tag') && value) {
        const lines = value.split('\n').filter(line => line.trim());
        let allValid = true;
        
        for (let line of lines) {
            const validChars = /^[a-zA-Z0-9_-]*$/;
            if (!validChars.test(line.trim())) {
                allValid = false;
                break;
            }
        }
        
        if (!allValid) {
            input.style.borderColor = '#ef4444';
            input.title = '标签只能包含字母、数字、下划线和连字符，每行一个标签';
            return false;
        } else {
            input.style.borderColor = '#e2e8f0';
            input.title = '';
        }
    }
    
    // 执行行数一致性校验
    validateRowConsistency(input);
    
    return true;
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
    
    const seq5Lines = seq5Input.value.split('\n').filter(line => line.trim()).length;
    const tag5Lines = tag5Input.value.split('\n').filter(line => line.trim()).length;
    const seq3Lines = seq3Input.value.split('\n').filter(line => line.trim()).length;
    const tag3Lines = tag3Input.value.split('\n').filter(line => line.trim()).length;
    
    // 校验5'序列和5'标签行数一致
    if (seq5Lines !== tag5Lines && (seq5Lines > 0 || tag5Lines > 0)) {
        seq5Input.style.borderColor = '#f59e0b';
        tag5Input.style.borderColor = '#f59e0b';
        seq5Input.title = `5'序列和5'标签行数不一致（序列: ${seq5Lines}行，标签: ${tag5Lines}行）`;
        tag5Input.title = `5'序列和5'标签行数不一致（序列: ${seq5Lines}行，标签: ${tag5Lines}行）`;
    } else {
        // 如果之前没有其他错误，恢复默认样式
        if (seq5Input.style.borderColor !== '#ef4444') {
            seq5Input.style.borderColor = '#e2e8f0';
            seq5Input.title = '';
        }
        if (tag5Input.style.borderColor !== '#ef4444') {
            tag5Input.style.borderColor = '#e2e8f0';
            tag5Input.title = '';
        }
    }
    
    // 校验3'序列和3'标签行数一致
    if (seq3Lines !== tag3Lines && (seq3Lines > 0 || tag3Lines > 0)) {
        seq3Input.style.borderColor = '#f59e0b';
        tag3Input.style.borderColor = '#f59e0b';
        seq3Input.title = `3'序列和3'标签行数不一致（序列: ${seq3Lines}行，标签: ${tag3Lines}行）`;
        tag3Input.title = `3'序列和3'标签行数不一致（序列: ${seq3Lines}行，标签: ${tag3Lines}行）`;
    } else {
        // 如果之前没有其他错误，恢复默认样式
        if (seq3Input.style.borderColor !== '#ef4444') {
            seq3Input.style.borderColor = '#e2e8f0';
            seq3Input.title = '';
        }
        if (tag3Input.style.borderColor !== '#ef4444') {
            tag3Input.style.borderColor = '#e2e8f0';
            tag3Input.title = '';
        }
    }
}

// 添加输入验证事件监听器
tableBody.addEventListener('input', function(e) {
    if (e.target.classList.contains('seq-input') || e.target.classList.contains('tag-input')) {
        validateInput(e.target);
    }
});

// 导出配置数据（可选功能）
function exportConfig() {
    const configData = collectConfigData();
    const exportData = {
        timestamp: new Date().toISOString(),
        config: configData,
        totalRows: configData.length
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `sequence-config-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
}

// 导入配置数据（可选功能）
function importConfig(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            if (data.config && Array.isArray(data.config)) {
                // 清空现有行
                tableBody.innerHTML = '';
                rowCount = 0;
                
                // 添加导入的行
                data.config.forEach((config, index) => {
                    if (index < maxRows) {
                        const row = createConfigRow();
                        const inputs = row.querySelectorAll('textarea');
                        
                        inputs.forEach(input => {
                            const type = input.dataset.type;
                            if (config[type] && Array.isArray(config[type])) {
                                input.value = config[type].join('\n');
                            } else if (config[type]) {
                                input.value = config[type];
                            }
                        });
                        
                        tableBody.appendChild(row);
                        rowCount++;
                    }
                });
                
                updateAddButtonState();
                refreshDiagram();
                alert('配置导入成功！');
            }
        } catch (error) {
            alert('配置文件格式错误！');
            console.error('导入错误:', error);
        }
    };
    reader.readAsText(file);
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
}

// 全局配置数据管理
let globalConfig = {
    threads: 20,
    minLength: 100,
    fusion: '',
    fusionErrrate: 0.2,
    windowSize: '400,400',
    writeType: 'type',
    pos: false,
    fusionModeEnabled: false,
    shift: 3,
    maxdist: 4,
    idSep: '%',
    trimN: 0,
    num: 500000
};

// 默认配置值
const defaultConfig = {
    threads: 20,
    minLength: 100,
    fusion: '',
    fusionErrrate: 0.2,
    windowSize: '400,400',
    writeType: 'type',
    pos: false,
    fusionModeEnabled: false,
    shift: 3,
    maxdist: 4,
    idSep: '%',
    trimN: 0,
    num: 500000
};

// 检测值是否为默认值
function isDefaultValue(elementId, value) {
    const defaultValue = defaultConfig[elementId];
    if (elementId === 'pos' || elementId === 'fusionModeEnabled') {
        return value === defaultValue;
    } else if (elementId === 'fusionErrrate') {
        return parseFloat(value) === defaultValue;
    } else if (elementId === 'threads' || elementId === 'minLength' || elementId === 'shift' || elementId === 'maxdist' || elementId === 'trimN' || elementId === 'num') {
        return parseInt(value) === defaultValue;
    } else {
        return value === defaultValue.toString();
    }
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
    document.getElementById('fusionErrrate').value = config.fusionErrrate;
    document.getElementById('windowSize').value = config.windowSize;
    document.getElementById('writeType').value = config.writeType;
    document.getElementById('pos').checked = config.pos;
    document.getElementById('shift').value = config.shift;
    document.getElementById('maxdist').value = config.maxdist;
    document.getElementById('idSep').value = config.idSep;
    document.getElementById('trimN').value = config.trimN;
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
    updateInputStyle('fusionErrrate', config.fusionErrrate);
    updateInputStyle('windowSize', config.windowSize);
    updateInputStyle('writeType', config.writeType);
    updateInputStyle('pos', config.pos);
    updateInputStyle('fusionModeEnabled', config.fusionModeEnabled);
    updateInputStyle('shift', config.shift);
    updateInputStyle('maxdist', config.maxdist);
    updateInputStyle('idSep', config.idSep);
    updateInputStyle('trimN', config.trimN);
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
        fusionErrrate: parseFloat(document.getElementById('fusionErrrate').value) || 0.2,
        windowSize: document.getElementById('windowSize').value.trim() || '400,400',
        writeType: document.getElementById('writeType').value,
        pos: document.getElementById('pos').checked,
        fusionModeEnabled: fusionCheckbox ? fusionCheckbox.checked : false,
        shift: parseInt(document.getElementById('shift').value) || 3,
        maxdist: parseInt(document.getElementById('maxdist').value) || 4,
        idSep: document.getElementById('idSep').value.trim() || '%',
        trimN: parseInt(document.getElementById('trimN').value) || 0,
        num: parseInt(document.getElementById('num').value) || 500000
    };
    
    // 保存到localStorage
    localStorage.setItem('jasperGlobalConfig', JSON.stringify(globalConfig));
    
    console.log('全局配置已保存:', globalConfig);
}

// 获取全局配置
function getGlobalConfig() {
    const saved = localStorage.getItem('jasperGlobalConfig');
    if (saved) {
        try {
            return JSON.parse(saved);
        } catch (e) {
            console.error('解析全局配置失败:', e);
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
    document.getElementById('fusionErrrate').value = defaultConfig.fusionErrrate;
    document.getElementById('windowSize').value = defaultConfig.windowSize;
    document.getElementById('writeType').value = defaultConfig.writeType;
    document.getElementById('pos').checked = defaultConfig.pos;
    document.getElementById('shift').value = defaultConfig.shift;
    document.getElementById('maxdist').value = defaultConfig.maxdist;
    document.getElementById('idSep').value = defaultConfig.idSep;
    document.getElementById('trimN').value = defaultConfig.trimN;
    document.getElementById('num').value = defaultConfig.num;
    
    const fusionCheckbox = document.getElementById('fusionModeCheckbox');
    if (fusionCheckbox) {
        fusionCheckbox.checked = defaultConfig.fusionModeEnabled;
    }
    
    // 更新所有输入框的样式为默认值样式
    updateInputStyle('threads', defaultConfig.threads);
    updateInputStyle('minLength', defaultConfig.minLength);
    updateInputStyle('fusion', defaultConfig.fusion);
    updateInputStyle('fusionErrrate', defaultConfig.fusionErrrate);
    updateInputStyle('windowSize', defaultConfig.windowSize);
    updateInputStyle('writeType', defaultConfig.writeType);
    updateInputStyle('pos', defaultConfig.pos);
    updateInputStyle('fusionModeEnabled', defaultConfig.fusionModeEnabled);
    updateInputStyle('shift', defaultConfig.shift);
    updateInputStyle('maxdist', defaultConfig.maxdist);
    updateInputStyle('idSep', defaultConfig.idSep);
    updateInputStyle('trimN', defaultConfig.trimN);
    updateInputStyle('num', defaultConfig.num);
    
    // 保存到localStorage
    localStorage.setItem('jasperGlobalConfig', JSON.stringify(globalConfig));
    
    console.log('配置已重置为默认值');
    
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
    document.getElementById('patternErrate5').value = defaultOptionsConfig.patternErrate5;
    document.getElementById('patternErrate3').value = defaultOptionsConfig.patternErrate3;
    document.getElementById('match').value = defaultOptionsConfig.match;
    
    // 更新输入框样式为默认值样式
    updateOptionsInputStyle('patternErrate5', defaultOptionsConfig.patternErrate5);
    updateOptionsInputStyle('patternErrate3', defaultOptionsConfig.patternErrate3);
    updateOptionsInputStyle('match', defaultOptionsConfig.match);
    
    // 保存到localStorage
    localStorage.setItem('jasperOptionsConfigs', JSON.stringify(optionsConfigs));
    
    console.log(`第${currentRowIndex + 1}行的选项配置已重置为默认值`);
    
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
        'threads', 'minLength', 'fusion', 'fusionErrrate', 
        'windowSize', 'writeType', 'pos', 'fusionModeEnabled',
        'shift', 'maxdist', 'idSep', 'trimN', 'num'
    ];
    
    inputElements.forEach(elementId => {
        const element = document.getElementById(elementId);
        if (element) {
            // 移除之前的事件监听器（避免重复添加）
            element.removeEventListener('input', handleGlobalConfigInput);
            element.removeEventListener('change', handleGlobalConfigInput);
            
            // 添加新的事件监听器
            if (elementId === 'pos' || elementId === 'fusionModeEnabled') {
                element.addEventListener('change', handleGlobalConfigInput);
            } else {
                element.addEventListener('input', handleGlobalConfigInput);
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
    } else if (elementId === 'fusionErrrate') {
        value = parseFloat(element.value) || 0;
    } else if (elementId === 'threads' || elementId === 'minLength') {
        value = parseInt(element.value) || 0;
    } else {
        value = element.value;
    }
    
    // 更新样式
    updateInputStyle(elementId, value);
    
    // 如果trim_n发生变化，延迟更新剪刀显示
    if (elementId === 'trimN') {
        setTimeout(() => {
            const configData = collectConfigData();
            // 保存全局配置和configData
            saveGlobalConfig();
            saveOptionsConfig();
            updateScissorsDisplay(configData);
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
                console.log('Fusion模式已开启，使用Barcode1序列作为fusion pattern:', barcode1Sequences);
            }
        }
    } else {
        // 关闭fusion模式，清空fusion textarea
        fusionTextarea.value = '';
        console.log('Fusion模式已关闭');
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
    
    const sequences5 = seq5Input ? seq5Input.value.split('\n').filter(line => line.trim()) : [];
    const sequences3 = seq3Input ? seq3Input.value.split('\n').filter(line => line.trim()) : [];
    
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
                console.log('自动更新fusion pattern为Barcode1序列:', barcode1Sequences);
            }
        }
    }
}

// 悬浮框位置调整功能
function initializeTooltipPositioning() {
    const helpIcons = document.querySelectorAll('.help-icon');
    
    helpIcons.forEach(icon => {
        icon.addEventListener('mouseenter', function() {
            adjustTooltipPosition(this);
        });
        
        icon.addEventListener('mouseleave', function() {
            resetTooltipPosition(this);
        });
    });
}

function adjustTooltipPosition(icon) {
    const rect = icon.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    
    // 计算悬浮框应该显示的位置
    const spaceAbove = rect.top;
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceLeft = rect.left;
    const spaceRight = viewportWidth - rect.right;
    
    // 创建动态样式
    const styleId = 'dynamic-tooltip-style';
    let styleElement = document.getElementById(styleId);
    if (!styleElement) {
        styleElement = document.createElement('style');
        styleElement.id = styleId;
        document.head.appendChild(styleElement);
    }
    
    let tooltipCSS = '';
    
    if (spaceAbove > 120) {
        // 上方有足够空间，显示在上方
        tooltipCSS = `
            .help-icon:hover::after {
                position: fixed !important;
                bottom: ${viewportHeight - rect.top + 20}px !important;
                top: auto !important;
                left: ${rect.left + rect.width / 2}px !important;
                transform: translateX(-50%) !important;
            }
            .help-icon:hover::before {
                position: fixed !important;
                bottom: ${viewportHeight - rect.top + 10}px !important;
                top: auto !important;
                left: ${rect.left + rect.width / 2}px !important;
                transform: translateX(-50%) !important;
            }
        `;
    } else if (spaceBelow > 120) {
        // 下方有足够空间，显示在下方
        tooltipCSS = `
            .help-icon:hover::after {
                position: fixed !important;
                top: ${rect.bottom + 20}px !important;
                bottom: auto !important;
                left: ${rect.left + rect.width / 2}px !important;
                transform: translateX(-50%) !important;
            }
            .help-icon:hover::before {
                position: fixed !important;
                top: ${rect.bottom + 10}px !important;
                bottom: auto !important;
                left: ${rect.left + rect.width / 2}px !important;
                transform: translateX(-50%) !important;
                border-top-color: transparent !important;
                border-bottom-color: rgba(55, 65, 81, 0.95) !important;
            }
        `;
    } else if (spaceLeft > 200) {
        // 左侧有足够空间，显示在左侧
        tooltipCSS = `
            .help-icon:hover::after {
                position: fixed !important;
                right: ${viewportWidth - rect.left + 20}px !important;
                left: auto !important;
                top: ${rect.top + rect.height / 2}px !important;
                bottom: auto !important;
                transform: translateY(-50%) !important;
            }
            .help-icon:hover::before {
                position: fixed !important;
                right: ${viewportWidth - rect.left + 10}px !important;
                left: auto !important;
                top: ${rect.top + rect.height / 2}px !important;
                bottom: auto !important;
                transform: translateY(-50%) !important;
                border-top-color: transparent !important;
                border-right-color: rgba(55, 65, 81, 0.95) !important;
                border-left-color: transparent !important;
            }
        `;
    } else if (spaceRight > 200) {
        // 右侧有足够空间，显示在右侧
        tooltipCSS = `
            .help-icon:hover::after {
                position: fixed !important;
                left: ${rect.right + 20}px !important;
                right: auto !important;
                top: ${rect.top + rect.height / 2}px !important;
                bottom: auto !important;
                transform: translateY(-50%) !important;
            }
            .help-icon:hover::before {
                position: fixed !important;
                left: ${rect.right + 10}px !important;
                right: auto !important;
                top: ${rect.top + rect.height / 2}px !important;
                bottom: auto !important;
                transform: translateY(-50%) !important;
                border-top-color: transparent !important;
                border-left-color: rgba(55, 65, 81, 0.95) !important;
                border-right-color: transparent !important;
            }
        `;
    } else {
        // 空间不足，使用固定定位
        tooltipCSS = `
            .help-icon:hover::after {
                position: fixed !important;
                top: 50% !important;
                left: 50% !important;
                transform: translate(-50%, -50%) !important;
                z-index: 99999 !important;
            }
            .help-icon:hover::before {
                display: none !important;
            }
        `;
    }
    
    styleElement.textContent = tooltipCSS;
}

function resetTooltipPosition(icon) {
    // 重置为默认位置
    const styleElement = document.getElementById('dynamic-tooltip-style');
    if (styleElement) {
        styleElement.textContent = '';
    }
}

// 在初始化时调用悬浮框位置调整功能
document.addEventListener('DOMContentLoaded', function() {
    // 延迟初始化，确保所有元素都已加载
    setTimeout(() => {
        initializeTooltipPositioning();
    }, 100);
});

// ==================== 代码生成和显示功能 ====================

// 打开代码弹窗
function openCodeModal() {
    const modal = document.getElementById('codeModal');
    const codeDisplay = document.getElementById('generatedCode');
    const configDescription = document.getElementById('configDescription');
    
    // 生成代码
    const generatedCode = generateJasperCode();
    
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

// 生成Jasper运行代码（纯净版本）
function generateJasperCode() {
    const globalConfig = getCurrentGlobalConfig();
    const configData = collectConfigData();
    
    // 默认值定义
    const defaults = {
        threads: 20,
        minLength: 100,
        windowSize: '400,400',
        writeType: 'type',
        shift: 3,
        maxdist: 4,
        idSep: '%',
        trimN: 0,
        num: 500000,
        pos: false,
        fusion: '',
        fusionErrrate: 0.1
    };
    
    let code = 'jasper';
    let params = [];
    
    // 检查并添加修改过的参数
    if (globalConfig.threads !== defaults.threads) {
        params.push(`--threads ${globalConfig.threads}`);
    }
    
    if (globalConfig.minLength !== defaults.minLength) {
        params.push(`--min-length ${globalConfig.minLength}`);
    }
    
    if (globalConfig.windowSize !== defaults.windowSize) {
        params.push(`--window-size ${globalConfig.windowSize}`);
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
        params.push(`--id-sep "${globalConfig.idSep}"`);
    }
    
    if (globalConfig.trimN !== defaults.trimN) {
        params.push(`--trim-n ${globalConfig.trimN}`);
    }
    
    if (globalConfig.num !== defaults.num) {
        params.push(`--num ${globalConfig.num}`);
    }
    
    if (globalConfig.pos !== defaults.pos) {
        params.push('--pos');
    }
    
    if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
        params.push(`--fusion "${globalConfig.fusion}"`);
        if (globalConfig.fusionErrrate !== defaults.fusionErrrate) {
            params.push(`--fusion-errrate ${globalConfig.fusionErrrate}`);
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
        
        if (barcodeContent.trim()) {
            params.push(`-p CB.list`);
        }
        
        // 根据optionsConfigs的行数生成match和pattern-errate参数
        const defaultOptions = { patternErrate5: 0.2, patternErrate3: 0.2, match: 'single' };
        let matchValues = [];
        let patternErrateValues = [];
        
        // 为每一行生成对应的值
        for (let i = 0; i < configData.length; i++) {
            const options = getOptionsConfig(i);
            matchValues.push(options.match);
            // 合并5'端和3'端错误率
            patternErrateValues.push(`${options.patternErrate5},${options.patternErrate3}`);
        }
        
        // 检查是否有非默认值
        let hasCustomMatch = matchValues.some(value => value !== defaultOptions.match);
        let hasCustomPatternErrate = patternErrateValues.some(value => value !== `${defaultOptions.patternErrate5},${defaultOptions.patternErrate3}`);
        
        // 添加match参数（逗号分隔）
        if (hasCustomMatch) {
            params.push(`--match ${matchValues.join(',')}`);
        }
        
        // 添加pattern-errate参数（逗号分隔）
        if (hasCustomPatternErrate) {
            params.push(`--pattern-errate ${patternErrateValues.join(' ')}`);
        }
    }
    
    // 添加fusion参数（如果有fusion模式）
    if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
        params.push(`-f fusion.list`);
    }
    
    // 构建最终命令，每个参数换行显示
    let commandLines = ['jasper'];
    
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
        windowSize: '400,400',
        writeType: 'type',
        shift: 3,
        maxdist: 4,
        idSep: '%',
        trimN: 0,
        num: 500000,
        pos: false,
        fusion: '',
        fusionErrrate: 0.1
    };
    
    let html = '';
    let hasCustomConfig = false;
    
    // 检查是否有自定义的全局配置
    if (globalConfig.threads !== defaults.threads ||
        globalConfig.minLength !== defaults.minLength ||
        globalConfig.windowSize !== defaults.windowSize ||
        globalConfig.writeType !== defaults.writeType ||
        globalConfig.shift !== defaults.shift ||
        globalConfig.maxdist !== defaults.maxdist ||
        globalConfig.idSep !== defaults.idSep ||
        globalConfig.trimN !== defaults.trimN ||
        globalConfig.num !== defaults.num ||
        globalConfig.pos !== defaults.pos ||
        (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) ||
        globalConfig.fusionErrrate !== defaults.fusionErrrate) {
        
        hasCustomConfig = true;
        html += '<h4>全局参数配置:</h4><ul>';
        
        if (globalConfig.threads !== defaults.threads) {
            html += '<li><strong>线程数:</strong> ' + globalConfig.threads + '</li>';
        }
        if (globalConfig.minLength !== defaults.minLength) {
            html += '<li><strong>最小长度:</strong> ' + globalConfig.minLength + '</li>';
        }
        if (globalConfig.windowSize !== defaults.windowSize) {
            html += '<li><strong>窗口大小:</strong> ' + globalConfig.windowSize + '</li>';
        }
        if (globalConfig.writeType !== defaults.writeType) {
            html += '<li><strong>写入类型:</strong> ' + globalConfig.writeType + '</li>';
        }
        if (globalConfig.shift !== defaults.shift) {
            html += '<li><strong>位移值:</strong> ' + globalConfig.shift + '</li>';
        }
        if (globalConfig.maxdist !== defaults.maxdist) {
            html += '<li><strong>最大距离:</strong> ' + globalConfig.maxdist + '</li>';
        }
        if (globalConfig.idSep !== defaults.idSep) {
            html += '<li><strong>ID分隔符:</strong> <code>' + globalConfig.idSep + '</code></li>';
        }
        if (globalConfig.trimN !== defaults.trimN) {
            html += '<li><strong>修剪N:</strong> ' + globalConfig.trimN + '</li>';
        }
        if (globalConfig.num !== defaults.num) {
            html += '<li><strong>批处理数量:</strong> ' + globalConfig.num + '</li>';
        }
        if (globalConfig.pos !== defaults.pos) {
            html += '<li><strong>位置检测:</strong> ' + (globalConfig.pos ? '启用' : '禁用') + '</li>';
        }
        if (globalConfig.fusionModeEnabled && globalConfig.fusion.trim()) {
            html += '<li><strong>Fusion模式:</strong> 启用</li>';
            if (globalConfig.fusionErrrate !== defaults.fusionErrrate) {
                html += '<li><strong>Fusion错误率:</strong> ' + globalConfig.fusionErrrate + '</li>';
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
        const defaultOptions = { patternErrate5: 0.2, patternErrate3: 0.2, match: 'single' };
        let matchValues = [];
        let patternErrateValues = [];
        
        // 为每一行生成对应的值
        for (let i = 0; i < configData.length; i++) {
            const options = getOptionsConfig(i);
            matchValues.push(options.match);
            // 合并5'端和3'端错误率
            patternErrateValues.push(`${options.patternErrate5},${options.patternErrate3}`);
        }
        
        // 检查是否有非默认值
        let hasCustomMatch = matchValues.some(value => value !== defaultOptions.match);
        let hasCustomPatternErrate = patternErrateValues.some(value => value !== `${defaultOptions.patternErrate5},${defaultOptions.patternErrate3}`);
        
        // 显示选项配置参数
        if (hasCustomMatch || hasCustomPatternErrate) {
            html += '<li><strong>选项配置参数:</strong><ul>';
            if (hasCustomMatch) {
                html += `<li>match: ${matchValues.join(',')}</li>`;
            }
            if (hasCustomPatternErrate) {
                html += `<li>pattern-errate: ${patternErrateValues.join(',')}</li>`;
            }
            html += '</ul></li>';
        }
        
        // 显示每个Barcode的详细配置
        configData.forEach((config, index) => {
            const barcodeName = `Barcode${index + 1}`;
            let hasBarcodeConfig = false;
            
            // 检查是否有barcode配置
            if ((config['5seq'] && config['5seq'].length > 0) ||
                (config['5tag'] && config['5tag'].length > 0) ||
                (config['3seq'] && config['3seq'].length > 0) ||
                (config['3tag'] && config['3tag'].length > 0)) {
                hasBarcodeConfig = true;
            }
            
            if (hasBarcodeConfig) {
                html += `<li><strong>${barcodeName}:</strong><ul>`;
                
                if (config['5seq'] && config['5seq'].length > 0) {
                    html += `<li>5'序列: ${config['5seq'].join(', ')}</li>`;
                }
                if (config['5tag'] && config['5tag'].length > 0) {
                    html += `<li>5'标签: ${config['5tag'].join(', ')}</li>`;
                }
                if (config['3seq'] && config['3seq'].length > 0) {
                    html += `<li>3'序列: ${config['3seq'].join(', ')}</li>`;
                }
                if (config['3tag'] && config['3tag'].length > 0) {
                    html += `<li>3'标签: ${config['3tag'].join(', ')}</li>`;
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
            console.error('复制失败:', err);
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
        console.error('降级复制失败:', err);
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
    
    // 创建配置对象
    const config = {
        timestamp: new Date().toISOString(),
        globalConfig: globalConfig,
        barcodeConfigs: configData,
        optionsConfigs: optionsConfigs,
        version: '1.0.0',
        description: 'Jasper拆分配置文件'
    };
    
    // 生成JSON文件
    const dataStr = JSON.stringify(config, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    // 创建下载链接
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `jasper-config-${new Date().toISOString().split('T')[0]}.json`;
    
    // 触发下载
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // 显示下载成功提示
    showDownloadSuccessToast();
}

// 显示下载成功提示
function showDownloadSuccessToast() {
    // 创建临时提示框
    const toast = document.createElement('div');
    toast.className = 'copy-success-toast';
    toast.innerHTML = `
        <div class="toast-content">
            <span class="toast-icon">✓</span>
            <span class="toast-message">配置文件下载成功！</span>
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
