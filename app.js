// 卡通钱包应用主逻辑
class CartoonWalletApp {
    constructor() {
        this.assets = this.loadAssets();
        this.settings = this.loadSettings();
        this.currentAssetType = '';
        this.init();
    }

    // 初始化应用
    init() {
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
            soundEffects: true
        };
        
        return JSON.parse(localStorage.getItem('cartoonWalletSettings')) || defaultSettings;
    }

    // 保存资产数据
    saveAssets() {
        localStorage.setItem('cartoonWalletAssets', JSON.stringify(this.assets));
    }

    // 设置事件监听器
    setupEventListeners() {
        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
            if (e.key === 'Enter' && document.getElementById('inputModal').classList.contains('flex')) {
                this.saveAmount();
            }
        });

        // 窗口大小变化
        window.addEventListener('resize', () => {
            if (window.echarts) {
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

    // 打开模态框
    openModal(assetType) {
        this.currentAssetType = assetType;
        
        const assetNames = {
            bank: '银行卡 (小猪储蓄罐)',
            alipay: '支付宝 (蓝口袋)',
            cash: '灵活金额 (零花信封)',
            lent: '借出 (风筝)',
            stock: '股票 (过山车)',
            property: '地产 (小房子)',
            debt: '欠款 (乌云)',
            custom: '自定义资产'
        };
        
        if (assetType === 'custom') {
            document.getElementById('modalTitle').textContent = '添加自定义资产';
            document.getElementById('modalSubtitle').textContent = '请输入资产信息';
            document.getElementById('amountInput').value = '';
            document.getElementById('noteInput').value = '';
        } else {
            document.getElementById('modalTitle').textContent = `更新 ${assetNames[assetType]}`;
            document.getElementById('modalSubtitle').textContent = `当前金额: ¥${this.assets[assetType]?.amount || 0}`;
            document.getElementById('amountInput').value = this.assets[assetType]?.amount || '';
            document.getElementById('noteInput').value = '';
        }
        
        // 显示或隐藏收入类型选择
        const incomeTypeSection = document.getElementById('incomeTypeSection');
        const isDebt = assetType === 'debt';
        
        if (isDebt) {
            incomeTypeSection.style.display = 'none';
        } else {
            incomeTypeSection.style.display = 'block';
            // 设置默认选择
            const activeRadio = document.querySelector('input[name="incomeType"][value="active"]');
            const passiveRadio = document.querySelector('input[name="incomeType"][value="passive"]');
            
            activeRadio.disabled = false;
            passiveRadio.disabled = false;
            
            if (['alipay', 'cash'].includes(assetType)) {
                activeRadio.checked = true;
            } else if (['bank', 'lent', 'stock', 'property'].includes(assetType)) {
                passiveRadio.checked = true;
            }
        }
        
        document.getElementById('inputModal').classList.remove('hidden');
        document.getElementById('inputModal').classList.add('flex');
        
        // 动画效果
        if (typeof anime !== 'undefined') {
            anime({
                targets: '#inputModal .bg-white',
                scale: [0.8, 1],
                opacity: [0, 1],
                duration: 300,
                easing: 'easeOutBack'
            });
        }
    }

    // 关闭模态框
    closeModal() {
        const modal = document.getElementById('inputModal');
        
        if (typeof anime !== 'undefined') {
            anime({
                targets: '#inputModal .bg-white',
                scale: [1, 0.8],
                opacity: [1, 0],
                duration: 200,
                easing: 'easeInBack',
                complete: () => {
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                }
            });
        } else {
            modal.classList.add('hidden');
            modal.classList.remove('flex');
        }
    }

    // 保存金额
    saveAmount() {
        const amount = parseFloat(document.getElementById('amountInput').value) || 0;
        const note = document.getElementById('noteInput').value;
        const incomeType = document.querySelector('input[name="incomeType"]:checked')?.value;
        
        // 如果是自定义资产，先创建资产结构
        if (this.currentAssetType === 'custom') {
            const customAssetId = 'custom_' + Date.now();
            
            this.assets[customAssetId] = {
                amount: amount,
                history: [],
                name: note || '自定义资产',
                icon: '⭐',
                description: '用户自定义资产'
            };
            
            this.currentAssetType = customAssetId;
        }
        
        if (this.assets[this.currentAssetType]) {
            const oldAmount = this.assets[this.currentAssetType].amount || 0;
            this.assets[this.currentAssetType].amount = amount;
            
            // 添加到历史记录
            const historyRecord = {
                date: new Date().toISOString().split('T')[0],
                amount: amount,
                oldAmount: oldAmount,
                note: note,
                timestamp: Date.now()
            };
            
            // 添加收入类型（如果不是欠款）
            if (this.currentAssetType !== 'debt' && incomeType) {
                historyRecord.incomeType = incomeType;
            }
            
            this.assets[this.currentAssetType].history.push(historyRecord);
            
            // 限制历史记录数量
            if (this.assets[this.currentAssetType].history.length > 100) {
                this.assets[this.currentAssetType].history = this.assets[this.currentAssetType].history.slice(-100);
            }
            
            this.saveAssets();
            
            // 如果是自定义资产，动态创建资产卡片
            if (this.currentAssetType.startsWith('custom_')) {
                this.createCustomAssetCard(this.currentAssetType, this.assets[this.currentAssetType]);
            }
            
            this.updateDisplay();
            this.updateIncomeTotals();
            this.closeModal();
            this.showToast('保存成功！');
            
            // 动画效果
            if (!this.currentAssetType.startsWith('custom_') && typeof anime !== 'undefined') {
                anime({
                    targets: `#${this.currentAssetType}-amount`,
                    scale: [1, 1.2, 1],
                    duration: 600,
                    easing: 'easeOutElastic(1, .8)'
                });
            }
        }
    }

    // 动态创建自定义资产卡片
    createCustomAssetCard(assetId, assetData) {
        const assetsGrid = document.querySelector('.grid.grid-cols-1.md\\:grid-cols-2.lg\\:grid-cols-3.xl\\:grid-cols-4');
        const addAssetCard = document.querySelector('.border-2.border-dashed.border-gray-300');
        
        // 创建新的资产卡片
        const newCard = document.createElement('div');
        newCard.className = 'asset-card rounded-3xl p-6 cursor-pointer';
        newCard.onclick = () => this.openModal(assetId);
        
        newCard.innerHTML = `
            <div class="text-center">
                <div class="w-16 h-16 mx-auto mb-4 bg-gradient-to-r from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-2xl">
                    ${assetData.icon}
                </div>
                <h3 class="text-lg font-bold text-gray-800 mb-2">${assetData.name}</h3>
                <div class="text-2xl font-bold text-purple-600" id="${assetId}-amount">¥${assetData.amount.toFixed(2)}</div>
                <p class="text-sm text-gray-500 mt-2">${assetData.description}</p>
            </div>
        `;
        
        // 在添加资产卡片前插入新卡片
        assetsGrid.insertBefore(newCard, addAssetCard);
        
        // 添加动画效果
        if (typeof anime !== 'undefined') {
            anime({
                targets: newCard,
                translateY: [50, 0],
                opacity: [0, 1],
                duration: 500,
                easing: 'easeOutBack'
            });
        }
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
        
        // 更新时间
        const lastUpdateElement = document.getElementById('lastUpdate');
        if (lastUpdateElement) {
            lastUpdateElement.textContent = new Date().toLocaleString('zh-CN');
        }
    }

    // 更新收入分类合计
    updateIncomeTotals() {
        let activeIncome = 0;
        let passiveIncome = 0;
        let totalDebt = 0;
        
        // 遍历所有资产，根据历史记录中的收入类型进行分类
        Object.keys(this.assets).forEach(assetType => {
            const amount = this.assets[assetType]?.amount || 0;
            const history = this.assets[assetType]?.history || [];
            
            if (assetType === 'debt') {
                totalDebt += amount;
            } else {
                // 查找最新的历史记录中的收入类型
                let incomeType = null;
                if (history.length > 0) {
                    // 按时间戳排序，获取最新的记录
                    const latestRecord = history.sort((a, b) => b.timestamp - a.timestamp)[0];
                    incomeType = latestRecord.incomeType;
                }
                
                // 如果没有收入类型记录，使用默认分类
                if (!incomeType) {
                    if (['alipay', 'cash'].includes(assetType)) {
                        incomeType = 'active';
                    } else {
                        incomeType = 'passive';
                    }
                }
                
                if (incomeType === 'active') {
                    activeIncome += amount;
                } else {
                    passiveIncome += amount;
                }
            }
        });
        
        // 更新显示
        const activeIncomeElement = document.getElementById('activeIncome');
        const passiveIncomeElement = document.getElementById('passiveIncome');
        const totalDebtElement = document.getElementById('totalDebt');
        
        if (activeIncomeElement) activeIncomeElement.textContent = `¥${activeIncome.toFixed(2)}`;
        if (passiveIncomeElement) passiveIncomeElement.textContent = `¥${passiveIncome.toFixed(2)}`;
        if (totalDebtElement) totalDebtElement.textContent = `¥${totalDebt.toFixed(2)}`;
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

    // 显示提示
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
}

// 全局应用实例
let app;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    app = new CartoonWalletApp();
});

// 导出到全局作用域的函数
function openModal(assetType) {
    app.openModal(assetType);
}

function closeModal() {
    app.closeModal();
}

function saveAmount() {
    app.saveAmount();
}

function updateDisplay() {
    app.updateDisplay();
}

function updateIncomeTotals() {
    app.updateIncomeTotals();
}

function showToast(message, type) {
    app.showToast(message, type);
}