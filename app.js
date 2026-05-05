// =============================================
//  Ethereum Explorer — app.js
// =============================================

let currentAddress = "";
let transactionData = [];
let taggedAddresses = JSON.parse(localStorage.getItem('taggedAddresses')) || {};
let tokenDistributionChart = null;

const tokenContract = "0x6b175474e89094c44da98b954eedeac495271d0f"; // DAI
const DUMMY_ADDRESS = "0x1234567890abcdef1234567890abcdef12345678";
const API_BASE = 'https://eth-explorer-backend.onrender.com';

// ── Init ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', function () {
  renderChart();
  drawGasChart();
  updateTokenDistributionChart();
  updateTaggedAddressesList();

  // Restore saved theme
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    document.querySelector(".theme-toggle").textContent = "🌞 Light Theme";
  }
});

// ── Wallet Connect ────────────────────────────
document.getElementById("connect").onclick = async () => {
  if (window.ethereum) {
    try {
      const [acct] = await ethereum.request({ method: "eth_requestAccounts" });
      currentAddress = acct;
      document.getElementById("inputAddress").value = acct;
      showNotification("✅ Wallet connected successfully!");
    } catch {
      showNotification("❌ Failed to connect wallet", true);
    }
  } else {
    showNotification("🔺 Please install MetaMask!", true);
  }
};

// ── Search ────────────────────────────────────
document.getElementById("search").onclick = () => {
  const addr = document.getElementById("inputAddress").value.trim();
  if (!addr) return showNotification("⚠️ Please enter an address", true);
  fetchData(addr);
};

document.getElementById("inputAddress").addEventListener("keypress", (e) => {
  if (e.key === "Enter") document.getElementById("search").click();
});

// ── Address Tags ──────────────────────────────
function setAddressTag() {
  const tag = document.getElementById("addressTag").value.trim();
  const addr = currentAddress;

  if (!addr) return showNotification("⚠️ Please search an address first", true);
  if (!tag) return showNotification("⚠️ Please enter a tag name", true);

  taggedAddresses[addr] = tag;
  localStorage.setItem('taggedAddresses', JSON.stringify(taggedAddresses));

  document.getElementById("currentTag").innerText = `Tag: ${tag}`;
  document.getElementById("addressTag").value = "";

  updateTaggedAddressesList();
  showNotification("✅ Tag saved!");
}

function updateTaggedAddressesList() {
  // Tags are saved silently — not displayed on the frontend
}

function loadTaggedAddress(address) {
  document.getElementById("inputAddress").value = address;
  document.getElementById("search").click();
}

function removeTag(address) {
  delete taggedAddresses[address];
  localStorage.setItem('taggedAddresses', JSON.stringify(taggedAddresses));
  updateTaggedAddressesList();
  showNotification("✅ Tag removed!");
}

function exportTags() {
  if (Object.keys(taggedAddresses).length === 0) {
    return showNotification("⚠️ No tagged addresses to export", true);
  }

  let csvContent = "data:text/csv;charset=utf-8,Tag,Address\n";
  Object.entries(taggedAddresses).forEach(([address, tag]) => {
    csvContent += `"${tag}","${address}"\n`;
  });

  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", `tagged_addresses_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showNotification("✅ Tags exported successfully!");
}

// ── Fetch Data ────────────────────────────────
async function fetchData(addr) {
  try {
    currentAddress = addr;
    document.getElementById("walletInfoCard").style.display = "block";
    document.getElementById("transactionsSection").style.display = "block";
    document.getElementById("walletInfoCard").scrollIntoView({ behavior: "smooth" });
    document.getElementById("walletAddress").innerText = "Address: " + addr;

    // Restore tag if exists
    if (taggedAddresses[addr]) {
      document.getElementById("currentTag").innerText = `Tag: ${taggedAddresses[addr]}`;
      document.getElementById("addressTag").value = "";
    } else {
      document.getElementById("currentTag").innerText = "";
    }

    // Set loading states
    document.getElementById("balance").innerHTML = '<div class="loading"></div>';
    document.getElementById("tokenBalance").innerHTML = '<div class="loading"></div>';
    document.getElementById("ensName").innerText = "Loading...";
    document.getElementById("search").disabled = false;

    const tableBody = document.querySelector("#txTable tbody");
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2rem;">
          <div class="loading"></div>
          <p style="margin-top: 1rem;">Loading transactions...</p>
        </td>
      </tr>
    `;

    if (addr.toLowerCase() === DUMMY_ADDRESS.toLowerCase()) {
      // ── Mock / Demo Data ──
      document.getElementById("balance").innerText = "2.5847";
      document.getElementById("tokenBalance").innerText = "1,250.00";
      document.getElementById("ensName").innerText = "vitalik.eth";

      const mockTokenData = {
        "ETH": 2.5847,
        "USDT": 1250.50,
        "USDC": 875.25,
        "DAI": 432.10,
        "WBTC": 0.05,
        "UNI": 45.75,
        "LINK": 12.30,
        "MATIC": 1500.00
      };
      updateTokenDistributionChart(mockTokenData);

      const mockTransactions = [
        { hash: "0x1234567890abcdef1234567890abcdef12345678", from: "0xabcdef1234567890abcdef1234567890abcdef12", to: "0x9876543210fedcba9876543210fedcba98765432", blockNumber: "18500000", time: "2024-01-15 10:30:45", value_eth: 0.25 },
        { hash: "0x2345678901bcdef02345678901bcdef023456789", from: "0xbcdef02345678901bcdef02345678901bcdef023", to: "0x8765432109edcba98765432109edcba987654321", blockNumber: "18499999", time: "2024-01-15 09:15:22", value_eth: 1.75 },
        { hash: "0x3456789012cdef123456789012cdef1234567890", from: "0xcdef123456789012cdef123456789012cdef1234", to: "0x7654321098dcba876543210987dcba9876543210", blockNumber: "18499998", time: "2024-01-15 08:45:10", value_eth: 0.10 },
        { hash: "0x4567890123def4567890123def4567890123def4", from: "0x1234567890abcdef1234567890abcdef12345678", to: "0xdef4567890123def4567890123def4567890123d", blockNumber: "18499997", time: "2024-01-15 07:20:33", value_eth: 2.50 },
        { hash: "0x5678901234ef5678901234ef5678901234ef5678", from: "0xef5678901234ef5678901234ef5678901234ef56", to: "0x1234567890abcdef1234567890abcdef12345678", blockNumber: "18499996", time: "2024-01-15 06:55:18", value_eth: 0.05 },
        { hash: "0x6789012345f6789012345f6789012345f6789012", from: "0x1234567890abcdef1234567890abcdef12345678", to: "0xf6789012345f6789012345f6789012345f678901", blockNumber: "18499995", time: "2024-01-15 05:42:07", value_eth: 0.75 },
        { hash: "0x789012345g789012345g789012345g789012345g", from: "0xg789012345g789012345g789012345g789012345", to: "0x1234567890abcdef1234567890abcdef12345678", blockNumber: "18499994", time: "2024-01-15 04:18:52", value_eth: 3.20 },
        { hash: "0x89012345h89012345h89012345h89012345h8901", from: "0x1234567890abcdef1234567890abcdef12345678", to: "0xh89012345h89012345h89012345h89012345h890", blockNumber: "18499993", time: "2024-01-15 03:33:41", value_eth: 0.15 },
        { hash: "0x9012345i9012345i9012345i9012345i9012345i90", from: "0xi9012345i9012345i9012345i9012345i9012345i", to: "0x1234567890abcdef1234567890abcdef12345678", blockNumber: "18499992", time: "2024-01-15 02:07:29", value_eth: 1.80 },
        { hash: "0x012345j012345j012345j012345j012345j012345", from: "0x1234567890abcdef1234567890abcdef12345678", to: "0xj012345j012345j012345j012345j012345j01234", blockNumber: "18499991", time: "2024-01-15 01:14:16", value_eth: 0.95 }
      ];

      transactionData = mockTransactions;
      tableBody.innerHTML = mockTransactions.map(tx => renderTxRow(tx)).join("");

    } else {
      // ── Real API Data ──
      try {
        const tokenDistResponse = await fetch(`${API_BASE}/token-distribution/${addr}`);
        const tokenDistData = await tokenDistResponse.json();

        document.getElementById("balance").innerText =
          tokenDistData.ETH !== undefined ? tokenDistData.ETH.toFixed(4) : "0.0000";

        if (tokenDistData.DAI !== undefined && tokenDistData.DAI > 0) {
          document.getElementById("tokenBalance").innerText = tokenDistData.DAI.toFixed(2);
        } else {
          const tokens = Object.keys(tokenDistData).filter(k => k !== 'ETH' && tokenDistData[k] > 0);
          document.getElementById("tokenBalance").innerText =
            tokens.length > 0 ? `${tokenDistData[tokens[0]].toFixed(2)} ${tokens[0]}` : "0.00";
        }

        updateTokenDistributionChart(tokenDistData);
      } catch (error) {
        console.error("Error fetching token distribution:", error);
        document.getElementById("balance").innerText = "0.0000";
        document.getElementById("tokenBalance").innerText = "0.00";
        updateTokenDistributionChart({ ETH: 0 });
      }

      document.getElementById("ensName").innerText = "No ENS name";

      try {
        const txResponse = await fetch(`${API_BASE}/transactions/${addr}`);
        const txData = await txResponse.json();

        if (Array.isArray(txData) && txData.length > 0) {
          const transactions = txData.slice(0, 10);
          transactionData = transactions;
          tableBody.innerHTML = transactions.map(tx => renderTxRow(tx)).join("");
        } else {
          tableBody.innerHTML = `
            <tr>
              <td colspan="6" style="text-align: center; padding: 2rem; opacity: 0.7;">
                No transactions found for this address
              </td>
            </tr>
          `;
          transactionData = [];
        }
      } catch (error) {
        console.error("Error fetching transactions:", error);
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; padding: 2rem; color: var(--error);">
              Failed to load transactions
            </td>
          </tr>
        `;
        transactionData = [];
      }
    }

    showNotification("✅ Data loaded successfully!");
  } catch (error) {
    console.error("Error fetching data:", error);
    showNotification("❌ Failed to fetch data. Please try again.", true);
  }
}

// Helper: render a single transaction row
function renderTxRow(tx) {
  return `
    <tr>
      <td><span class="hash-tooltip" data-full-hash="${tx.hash}">${tx.hash.slice(0, 10)}...</span></td>
      <td><span class="hash-tooltip" data-full-hash="${tx.from}">${tx.from.slice(0, 10)}...</span></td>
      <td><span class="hash-tooltip" data-full-hash="${tx.to}">${tx.to.slice(0, 10)}...</span></td>
      <td>${tx.blockNumber}</td>
      <td>${tx.time}</td>
      <td>${tx.value_eth.toFixed(6)}</td>
    </tr>
  `;
}

// ── ETH Price Chart ───────────────────────────
async function renderChart() {
  try {
    const response = await fetch(`${API_BASE}/ethprice`);
    const mockData = await response.json();
    const labels = mockData.map(d => new Date(d[0]).toLocaleDateString());
    const data = mockData.map(d => d[1]);

    const ctx = document.getElementById("ethChart").getContext("2d");
    new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'ETH/USD',
          data,
          borderColor: "#00d8ff",
          backgroundColor: "rgba(0, 216, 255, 0.1)",
          tension: 0.4,
          fill: true,
          pointBackgroundColor: "#00d8ff",
          pointBorderColor: "#ffffff",
          pointBorderWidth: 2,
          pointRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: 'White' } } },
        scales: {
          x: { ticks: { color: 'White' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          y: { ticks: { color: 'White' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    });
  } catch (error) {
    console.error("Error rendering ETH chart:", error);
  }
}

// ── Gas Chart ─────────────────────────────────
async function drawGasChart() {
  try {
    const response = await fetch(`${API_BASE}/gasprice`);
    const mockGasData = await response.json();

    document.getElementById("slowGas").innerText = mockGasData.SafeGasPrice;
    document.getElementById("standardGas").innerText = mockGasData.ProposeGasPrice;
    document.getElementById("fastGas").innerText = mockGasData.FastGasPrice;

    const ctx = document.getElementById("gasChart").getContext("2d");
    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['🐌 Slow', '🚀 Standard', '⚡ Fast'],
        datasets: [{
          label: 'Gas Price (Gwei)',
          data: [
            parseInt(mockGasData.SafeGasPrice),
            parseInt(mockGasData.ProposeGasPrice),
            parseInt(mockGasData.FastGasPrice)
          ],
          backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
          borderRadius: 8,
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.1)'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: 'white' } } },
        scales: {
          x: { ticks: { color: 'white' }, grid: { color: 'rgba(255,255,255,0.1)' } },
          y: { ticks: { color: 'var(--text)' }, grid: { color: 'rgba(255,255,255,0.1)' } }
        }
      }
    });

    document.getElementById("gasPrice").innerHTML = `<p>Updated: ${new Date().toLocaleTimeString()}</p>`;
  } catch (error) {
    console.error("Error drawing gas chart:", error);
    document.getElementById("gasPrice").innerHTML = `<p style="color: var(--error);">Failed to load gas prices</p>`;
  }
}

// ── Token Distribution Chart ──────────────────
function updateTokenDistributionChart(tokenData = {}) {
  const ctx = document.getElementById("tokenChart").getContext("2d");

  if (tokenDistributionChart) tokenDistributionChart.destroy();

  if (Object.keys(tokenData).length === 0) {
    tokenData = { "ETH": 0, "DAI": 0, "USDT": 0, "USDC": 0, "Other": 0 };
  }

  let filteredTokens = Object.entries(tokenData).filter(([, balance]) => balance > 0);
  if (filteredTokens.length === 0) filteredTokens = [["No Tokens", 1]];

  const labels = filteredTokens.map(([token]) => token);
  const data = filteredTokens.map(([, balance]) => balance);

  const tokenColors = {
    "ETH": "#627EEA", "DAI": "#F5AC37", "USDT": "#26A17B",
    "USDC": "#2775CA", "WBTC": "#F7931A", "UNI": "#FF007A",
    "LINK": "#375BD2", "MATIC": "#8247E5", "SHIB": "#FFA409",
    "No Tokens": "#9CA3AF"
  };

  tokenDistributionChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        label: 'Token Distribution',
        data,
        backgroundColor: labels.map(l => tokenColors[l] || "#9CA3AF"),
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.1)',
        hoverBorderWidth: 3,
        hoverBorderColor: '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: 'white', padding: 15, font: { size: 12 }, usePointStyle: true, pointStyle: 'circle' }
        },
        tooltip: {
          backgroundColor: 'rgba(0,0,0,0.8)',
          titleColor: '#ffffff',
          bodyColor: '#ffffff',
          borderColor: 'var(--primary)',
          borderWidth: 1,
          callbacks: {
            label: function (context) {
              const value = context.parsed || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const pct = ((value / total) * 100).toFixed(1);
              return `${context.label}: ${value.toFixed(4)} (${pct}%)`;
            }
          }
        }
      },
      cutout: '50%',
      animation: { animateRotate: true, animateScale: true, duration: 1000 }
    }
  });
}

// ── Export CSV ────────────────────────────────
function exportCSV() {
  if (!transactionData.length) return showNotification("⚠️ No transactions to export", true);

  let csvContent = "data:text/csv;charset=utf-8,Hash,From,To,Block,Timestamp,Value(ETH)\n";
  transactionData.forEach(tx => {
    csvContent += `"${tx.hash}","${tx.from}","${tx.to}","${tx.blockNumber}","${tx.time}","${tx.value_eth}"\n`;
  });

  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", `eth_transactions_${currentAddress.slice(0, 10)}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showNotification("✅ Transactions exported successfully!");
}

// ── Theme Toggle ──────────────────────────────
function toggleTheme() {
  document.body.classList.toggle("light-theme");
  const isLight = document.body.classList.contains("light-theme");
  document.querySelector(".theme-toggle").textContent = isLight ? "🌞 Light Theme" : "🌙 Dark Theme";
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
  showNotification(`✅ Switched to ${isLight ? 'light' : 'dark'} theme!`);
}

// ── Notification ──────────────────────────────
function showNotification(message, isError = false) {
  const notif = document.createElement("div");
  Object.assign(notif.style, {
    position: "fixed",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    background: isError ? "var(--error)" : "var(--success)",
    color: "#fff",
    padding: "12px 24px",
    borderRadius: "8px",
    boxShadow: "0 5px 20px rgba(0,0,0,0.3)",
    fontWeight: "600",
    zIndex: "1000",
    maxWidth: "90%",
    textAlign: "center",
    animation: "slideUp 0.3s ease-out"
  });
  notif.textContent = message;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideUp {
      from { transform: translateX(-50%) translateY(100%); opacity: 0; }
      to   { transform: translateX(-50%) translateY(0);    opacity: 1; }
    }
    @keyframes slideDown {
      from { transform: translateX(-50%) translateY(0);    opacity: 1; }
      to   { transform: translateX(-50%) translateY(100%); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
  document.body.appendChild(notif);

  setTimeout(() => {
    notif.style.animation = "slideDown 0.3s ease-in";
    setTimeout(() => {
      notif.remove();
      style.remove();
    }, 300);
  }, 4000);
}

// ── Loading State ─────────────────────────────
function setLoadingState(isLoading) {
  const searchButton = document.getElementById('search');
  const connectButton = document.getElementById('connect');

  if (isLoading) {
    searchButton.innerHTML = '<div class="loading"></div> Searching...';
    searchButton.disabled = true;
    connectButton.disabled = true;
  } else {
    searchButton.innerHTML = '🔍 Search';
    searchButton.disabled = false;
    connectButton.disabled = false;
  }
}

// ── Keyboard Shortcuts ────────────────────────
document.addEventListener('keydown', function (e) {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    document.getElementById('inputAddress').focus();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 't') {
    e.preventDefault();
    toggleTheme();
  }
  if (e.key === 'Escape') {
    document.getElementById('inputAddress').value = '';
    document.getElementById('inputAddress').blur();
  }
});

// ── Connection Status ─────────────────────────
window.addEventListener('online',  () => showNotification('✅ Connection restored'));
window.addEventListener('offline', () => showNotification('❌ Connection lost', true));

window.addEventListener('error', function (e) {
  console.error('Global error:', e.error);
  showNotification('❌ An unexpected error occurred. Please refresh the page.', true);
});
