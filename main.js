// 卡通钱包 - 主要JavaScript文件
// 数据管理和功能实现

class CartoonWallet {
    constructor() {
        this.assets = this.loadAssets();
        this.settings = this.loadSettings();
        this.initializeApp();
    }

    // 初始化应用
    initializeApp() {
        this.setupEventListeners();
        this.updateDisplay();
        this.initializeAnimations();
    }

    // 加载资产数据
    loadAssets() {
        const defaultAssets = {
            bank: { amount: 0, history: [], name: '银行卡', icon: '🐷', description: '小猪储蓄罐' },
            alipay: { amount: 0, history: [], name: '支付宝', icon: '🔵', description: '蓝口袋' },
            cash: { amount: 0, history: [], name: '灵活金额', icon: '💌', description: '零花信封' },
            lent: { amount: 0, history: [], name: '借出', icon: '🪁', description: '风筝' },
            stock: { amount: 0, history: [], name: '股票', icon: '🎢', description: '过山车' },
            property: { amount: 0, history: [], name: '地产', icon: '🏠', description: '小房子' },
            debt: { amount: 0, history: [], name: '欠款', icon: '☁️', description: '乌云' }
        };
        
        return JSON.parse(localStorage.getItem('cartoonWalletAssets')) || defaultAssets;
    }

    // 加载设置
    loadSettings() {
        const defaultSettings = {
            autoBackup: true,
            animations: true,
            soundEffects: true,
            theme: 'default'
        };
        
        return JSON.parse(localStorage.getItem('cartoonWalletSettings')) || defaultSettings;
    }

    // 保存资产数据
    saveAssets() {
        localStorage.setItem('cartoonWalletAssets', JSON.stringify(this.assets));
        if (this.settings.autoBackup) {
            this.createBackup();
        }
    }

    // 保存设置
    saveSettings() {
        localStorage.setItem('cartoonWalletSettings', JSON.stringify(this.settings));
    }

    // 创建备份
    createBackup() {
        const backupData = {
            version: '1.0.0',
            timestamp: Date.now(),
            assets: this.assets,
            settings: this.settings
        };
        
        const timestamp = new Date().toISOString().split('T')[0];
        localStorage.setItem(`cartoonWalletBackup_${timestamp}`, JSON.stringify(backupData));
    }

    // 更新资产金额
    updateAsset(assetType, amount, note = '', incomeType = null) {
        if (this.assets[assetType]) {
            const oldAmount = this.assets[assetType].amount;
            this.assets[assetType].amount = parseFloat(amount) || 0;
            
            // 添加到历史记录
            const historyRecord = {
                date: new Date().toISOString().split('T')[0],
                amount: parseFloat(amount) || 0,
                oldAmount: oldAmount,
                note: note,
                timestamp: Date.now()
            };
            
            // 添加收入类型（如果不是欠款）
            if (assetType !== 'debt' && incomeType) {
                historyRecord.incomeType = incomeType;
            }
            
            this.assets[assetType].history.push(historyRecord);
            
            // 限制历史记录数量（最多保留100条）
            if (this.assets[assetType].history.length > 100) {
                this.assets[assetType].history = this.assets[assetType].history.slice(-100);
            }
            
            this.saveAssets();
            this.updateDisplay();
            this.playSuccessSound();
            return true;
        }
        return false;
    }

    // 获取总资产
    getTotalAssets() {
        let total = 0;
        Object.keys(this.assets).forEach(key => {
            if (key === 'debt') {
                total -= (this.assets[key]?.amount || 0);
            } else {
                total += (this.assets[key]?.amount || 0);
            }
        });
        return total;
    }
    
    // 获取主动收入
    getActiveIncome() {
        const activeIncomeTypes = ['alipay', 'cash'];
        let total = 0;
        activeIncomeTypes.forEach(type => {
            total += (this.assets[type]?.amount || 0);
        });
        return total;
    }
    
    // 获取被动收入
    getPassiveIncome() {
        const passiveIncomeTypes = ['bank', 'lent', 'stock', 'property'];
        let total = 0;
        passiveIncomeTypes.forEach(type => {
            total += (this.assets[type]?.amount || 0);
        });
        return total;
    }
    
    // 获取资产的收入类型（根据资产类型自动判断）
    getAssetIncomeType(assetType) {
        const activeIncomeTypes = ['alipay', 'cash'];
        const passiveIncomeTypes = ['bank', 'lent', 'stock', 'property'];
        
        if (activeIncomeTypes.includes(assetType)) {
            return 'active';
        } else if (passiveIncomeTypes.includes(assetType)) {
            return 'passive';
        } else {
            return null; // 欠款没有收入类型
        }
    }
    
    // 获取欠款总额
    getTotalDebt() {
        return (this.assets['debt']?.amount || 0);
    }

    // 获取资产历史变化
    getAssetHistory(assetType, days = 30) {
        if (!this.assets[assetType] || !this.assets[assetType].history) {
            return [];
        }
        
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        
        return this.assets[assetType].history.filter(record => {
            return new Date(record.date) >= cutoffDate;
        });
    }

    // 获取所有资产的历史数据（用于图表）
    getAllAssetsHistory(days = 30) {
        const history = [];
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        
        // 生成日期范围
        const dates = [];
        for (let i = 0; i < days; i++) {
            const date = new Date();
            date.setDate(date.getDate() - (days - 1 - i));
            dates.push(date.toISOString().split('T')[0]);
        }
        
        // 为每个日期计算总资产
        dates.forEach(date => {
            let totalForDate = 0;
            
            Object.keys(this.assets).forEach(assetType => {
                const assetHistory = this.assets[assetType].history || [];
                const recordForDate = assetHistory.find(record => record.date === date);
                
                if (recordForDate) {
                    if (assetType === 'debt') {
                        totalForDate -= recordForDate.amount;
                    } else {
                        totalForDate += recordForDate.amount;
                    }
                } else {
                    // 如果没有该日期的记录，使用最新的记录
                    const latestRecord = assetHistory
                        .filter(record => new Date(record.date) <= new Date(date))
                        .sort((a, b) => new Date(b.date) - new Date(a.date))[0];
                    
                    if (latestRecord) {
                        if (assetType === 'debt') {
                            totalForDate -= latestRecord.amount;
                        } else {
                            totalForDate += latestRecord.amount;
                        }
                    }
                }
            });
            
            history.push({
                date: date,
                total: totalForDate
            });
        });
        
        return history;
    }

    // 导出数据
    exportData() {
        const exportData = {
            version: '1.0.0',
            exportDate: new Date().toISOString(),
            totalAssets: this.getTotalAssets(),
            assets: this.assets,
            settings: this.settings
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cartoon-wallet-export-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('数据导出成功！');
    }

    // 导入数据
    importData(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    
                    if (data.assets) {
                        this.assets = data.assets;
                        this.saveAssets();
                    }
                    
                    if (data.settings) {
                        this.settings = { ...this.settings, ...data.settings };
                        this.saveSettings();
                    }
                    
                    this.updateDisplay();
                    this.showToast('数据导入成功！');
                    resolve(data);
                } catch (error) {
                    this.showToast('导入失败：文件格式错误', 'error');
                    reject(error);
                }
            };
            reader.onerror = () => {
                this.showToast('导入失败：文件读取错误', 'error');
                reject(new Error('File reading error'));
            };
            reader.readAsText(file);
        });
    }

    // 导出CSV
    exportCSV() {
        const assetNames = {
            bank: '银行卡',
            alipay: '支付宝',
            cash: '灵活金额',
            lent: '借出',
            stock: '股票',
            property: '地产',
            debt: '欠款'
        };
        
        let csvContent = '日期,资产类型,金额,旧金额,变化,备注\n';
        
        Object.keys(this.assets).forEach(assetType => {
            const history = this.assets[assetType]?.history || [];
            history.forEach(record => {
                const change = record.amount - record.oldAmount;
                csvContent += `${record.date},${assetNames[assetType]},${record.amount},${record.oldAmount},${change},"${record.note || ''}"\n`;
            });
        });
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cartoon-wallet-data-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showToast('CSV导出成功！');
    }

    // 清空所有数据
    clearAllData() {
        this.assets = this.loadAssets(); // 重置为默认值
        this.saveAssets();
        this.updateDisplay();
        this.showToast('所有数据已清空！');
    }

    // 更新显示
    updateDisplay() {
        // 更新总资产显示
        const totalElement = document.getElementById('totalAmount');
        if (totalElement) {
            totalElement.textContent = `¥${this.getTotalAssets().toFixed(2)}`;
        }
        
        // 更新各资产显示
        Object.keys(this.assets).forEach(assetType => {
            const element = document.getElementById(`${assetType}-amount`);
            if (element) {
                element.textContent = `¥${(this.assets[assetType].amount || 0).toFixed(2)}`;
            }
        });
        
        // 更新收入分类显示
        const activeIncomeElement = document.getElementById('activeIncome');
        const passiveIncomeElement = document.getElementById('passiveIncome');
        const totalDebtElement = document.getElementById('totalDebt');
        
        if (activeIncomeElement) {
            activeIncomeElement.textContent = `¥${this.getActiveIncome().toFixed(2)}`;
        }
        if (passiveIncomeElement) {
            passiveIncomeElement.textContent = `¥${this.getPassiveIncome().toFixed(2)}`;
        }
        if (totalDebtElement) {
            totalDebtElement.textContent = `¥${this.getTotalDebt().toFixed(2)}`;
        }
        
        // 更新时间
        const lastUpdateElement = document.getElementById('lastUpdate');
        if (lastUpdateElement) {
            lastUpdateElement.textContent = new Date().toLocaleString('zh-CN');
        }
    }

    // 设置事件监听器
    setupEventListeners() {
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
        
        // 窗口大小变化
        window.addEventListener('resize', () => {
            if (window.echarts) {
                // 重新调整图表大小
                const charts = document.querySelectorAll('[id$="Chart"]');
                charts.forEach(chartElement => {
                    const chart = echarts.getInstanceByDom(chartElement);
                    if (chart) {
                        chart.resize();
                    }
                });
            }
        });
    }

    // 初始化动画
    initializeAnimations() {
        if (!this.settings.animations) return;
        
        // 页面加载动画
        if (typeof anime !== 'undefined') {
            anime({
                targets: '.asset-card, .setting-card, .stats-card, .chart-container',
                translateY: [50, 0],
                opacity: [0, 1],
                delay: anime.stagger(100),
                duration: 800,
                easing: 'easeOutElastic(1, .8)'
            });
        }
    }

    // 播放成功音效
    playSuccessSound() {
        if (!this.settings.soundEffects) return;
        
        // 创建简单的音效
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(1000, audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
    }

    // 显示提示消息
    showToast(message, type = 'success') {
        const toast = document.getElementById('successToast') || this.createToastElement();
        const toastMessage = document.getElementById('toastMessage');
        
        if (toastMessage) {
            toastMessage.textContent = message;
        }
        
        // 更新样式
        toast.classList.remove('bg-green-500', 'bg-red-500', 'bg-blue-500');
        
        switch (type) {
            case 'error':
                toast.classList.add('bg-red-500');
                break;
            case 'info':
                toast.classList.add('bg-blue-500');
                break;
            default:
                toast.classList.add('bg-green-500');
        }
        
        // 显示动画
        toast.classList.remove('translate-x-full');
        
        // 自动隐藏
        setTimeout(() => {
            toast.classList.add('translate-x-full');
        }, 3000);
    }

    // 创建提示元素
    createToastElement() {
        const toast = document.createElement('div');
        toast.id = 'successToast';
        toast.className = 'fixed top-20 right-4 text-white px-6 py-3 rounded-lg shadow-lg transform translate-x-full transition-transform duration-300 z-50';
        toast.innerHTML = `
            <div class="flex items-center space-x-2">
                <span>✅</span>
                <span id="toastMessage">操作成功！</span>
            </div>
        `;
        document.body.appendChild(toast);
        return toast;
    }

    // 关闭所有模态框
    closeAllModals() {
        const modals = document.querySelectorAll('.modal');
        modals.forEach(modal => {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        });
    }

    // 获取资产分布数据（用于饼图）
    getAssetDistributionData() {
        const colors = ['#5BC0EB', '#4ECDC4', '#FFD766', '#FF6B6B', '#A8E6CF', '#C7CEEA', '#FFB6C1'];
        const data = [];
        let colorIndex = 0;
        
        Object.keys(this.assets).forEach(key => {
            const amount = Math.abs(this.assets[key]?.amount || 0);
            if (amount > 0) {
                data.push({
                    value: amount,
                    name: this.assets[key].name,
                    itemStyle: {
                        color: colors[colorIndex % colors.length]
                    }
                });
                colorIndex++;
            }
        });
        
        return data;
    }

    // 获取资产对比数据（用于柱状图）
    getAssetComparisonData() {
        const names = [];
        const values = [];
        
        Object.keys(this.assets).forEach(key => {
            const amount = Math.abs(this.assets[key]?.amount || 0);
            if (amount > 0) {
                names.push(this.assets[key].name);
                values.push(amount);
            }
        });
        
        return { names, values };
    }
}

// 全局实例
let cartoonWallet;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    cartoonWallet = new CartoonWallet();
});

// 导出到全局作用域
window.CartoonWallet = CartoonWallet;