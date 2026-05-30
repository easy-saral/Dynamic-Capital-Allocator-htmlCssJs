document.addEventListener('DOMContentLoaded', () => {
    // Structural Asset Definitions
    const assetsConfig = [
        { id: 'equity', name: 'Equity (Index)', color: 'var(--accent-blue)' },
        { id: 'debt', name: 'Debt (Bonds)', color: 'var(--accent-purple)' },
        { id: 'gold', name: 'Gold (Commodity)', color: 'var(--accent-gold)' }
    ];

    // DOM Elements
    const totalCapitalInput = document.getElementById('total-capital');
    const aggressionSlider = document.getElementById('aggression-factor');
    const aggressionDisplay = document.getElementById('aggression-display');
    const inputsContainer = document.getElementById('asset-inputs-container');
    const visualContainer = document.getElementById('allocation-visuals');
    const actionBody = document.getElementById('action-body');

    // 1. Build Market Data UI
    function buildUI() {
        assetsConfig.forEach(asset => {
            const card = document.createElement('div');
            card.className = `card asset-card ${asset.id}`;
            card.innerHTML = `
                <div class="asset-header">
                    <span class="asset-title" style="color: ${asset.color}">${asset.name}</span>
                    <span class="dd-badge" id="dd-${asset.id}">0.0% Discount</span>
                </div>
                <div class="input-row">
                    <div>
                        <label>Current Market Price (₹)</label>
                        <input type="number" id="price-${asset.id}" value="100" min="1" step="0.5">
                    </div>
                    <div>
                        <label>All-Time High (ATH) (₹)</label>
                        <input type="number" id="ath-${asset.id}" value="100" min="1" step="0.5">
                    </div>
                </div>
            `;
            inputsContainer.appendChild(card);
        });

        // Event Listeners
        totalCapitalInput.addEventListener('input', calculateDeployment);
        
        aggressionSlider.addEventListener('input', (e) => {
            aggressionDisplay.textContent = `${parseFloat(e.target.value).toFixed(1)}x`;
            calculateDeployment();
        });

        const allInputs = document.querySelectorAll('input[type="number"]');
        allInputs.forEach(input => input.addEventListener('input', calculateDeployment));
        
        // Mock data to demonstrate the math immediately upon opening
        document.getElementById('price-equity').value = 850; // Equity is down 15%
        document.getElementById('ath-equity').value = 1000;
        document.getElementById('price-debt').value = 100;   // Debt is flat
        document.getElementById('ath-debt').value = 100;
        document.getElementById('price-gold').value = 2800;  // Gold is down 6.6%
        document.getElementById('ath-gold').value = 3000;
        
        calculateDeployment();
    }

    // 2. The Capital Allocation Engine
    function calculateDeployment() {
        const totalCapital = parseFloat(totalCapitalInput.value) || 0;
        const aggression = parseFloat(aggressionSlider.value);
        
        let totalRawWeight = 0;
        const assetData = [];

        // Phase A: Calculate Drawdowns & Mathematical Weight
        assetsConfig.forEach(asset => {
            let price = parseFloat(document.getElementById(`price-${asset.id}`).value) || 0;
            const ath = parseFloat(document.getElementById(`ath-${asset.id}`).value) || price;

            // Auto-correct if current price breaks above ATH
            if (price > ath) { document.getElementById(`ath-${asset.id}`).value = price; }
            const validAth = Math.max(price, ath);

            // Drawdown calculation: (ATH - Price) / ATH
            let drawdownPct = 0;
            if (validAth > 0) {
                drawdownPct = (validAth - price) / validAth;
            }
            
            // Update the UI Badge
            document.getElementById(`dd-${asset.id}`).textContent = `-${(drawdownPct * 100).toFixed(1)}% Discount`;

            // Core Logic: Base Weight is 1. We ADD the drawdown multiplied by aggression.
            // If asset is at ATH (0% drawdown), weight is just 1.
            const rawWeight = 1 + (aggression * drawdownPct);
            totalRawWeight += rawWeight;

            assetData.push({ id: asset.id, name: asset.name, color: asset.color, price, rawWeight });
        });

        // Phase B: Normalize Targets and Assign Capital
        visualContainer.innerHTML = '';
        actionBody.innerHTML = '';

        assetData.forEach(data => {
            // Normalize raw weights to perfect percentages (out of 100%)
            const targetWeightPct = totalRawWeight > 0 ? (data.rawWeight / totalRawWeight) : 0;
            
            // Assign actual Rupee values based on the calculated percentage
            const assignedCapital = totalCapital * targetWeightPct;
            
            // Calculate how many units that capital buys at the current price
            const unitsToBuy = data.price > 0 ? assignedCapital / data.price : 0;

            // 1. Render Visual Percentage Bars
            visualContainer.innerHTML += `
                <div class="alloc-row">
                    <div class="alloc-labels">
                        <span style="color: ${data.color}">${data.name}</span>
                        <strong>${(targetWeightPct * 100).toFixed(1)}%</strong>
                    </div>
                    <div class="bar-container">
                        <div class="bar-target" style="width: ${(targetWeightPct * 100)}%; background: ${data.color};"></div>
                    </div>
                </div>
            `;

            // 2. Render Deployment Ledger Rows
            actionBody.innerHTML += `
                <tr>
                    <td><strong style="color: ${data.color}">${data.name}</strong></td>
                    <td style="font-weight: 600;">${(targetWeightPct * 100).toFixed(1)}%</td>
                    <td style="color: var(--accent-emerald); font-weight: 600;">₹${assignedCapital.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                    <td>${unitsToBuy.toFixed(2)} Units</td>
                </tr>
            `;
        });
    }

    // Initialize the application
    buildUI();
});