// AI-Powered Medical Chatbot for Heart Disease Prediction App logic

// Initial mock reports to seed the simulation database
const SEED_REPORTS = [
    {
        id: "RPT-9042",
        patientName: "Sarah Jenkins",
        patientEmail: "sarah.j@example.com",
        date: "2026-06-10 11:24",
        scanType: "ECG",
        modelUsed: "ViT (Vision Transformer)",
        confidence: 94.2,
        status: "Heart Disease Detected",
        anomalies: ["Arrhythmia", "Myocardial Infarction Indicator"],
        imageSrc: "assets/sample_ecg.png",
        chatbotLog: [
            { sender: "bot", text: "Hello Sarah, I see your ECG indicates potential Arrhythmia and Myocardial Infarction signs (94.2% confidence). How can I help you today?" },
            { sender: "user", text: "What precautions should I take?" },
            { sender: "bot", text: "Given these findings, you should avoid strenuous physical activity, limit caffeine, and monitor for chest pain or shortness of breath. Please consult a cardiologist immediately." }
        ],
        doctorNotes: "ECG shows ST-segment elevation. Patient needs immediate cardiology review and stress testing.",
        doctorSignature: "Dr. Elizabeth Vance, FACC",
        isApproved: true,
        riskScore: 94.2
    },
    {
        id: "RPT-7719",
        patientName: "Marcus Vance",
        patientEmail: "marcus.v@example.com",
        date: "2026-06-11 09:15",
        scanType: "Chest X-ray",
        modelUsed: "ResNet-50",
        confidence: 86.7,
        status: "Heart Disease Detected",
        anomalies: ["Cardiomegaly (Enlarged Heart)"],
        imageSrc: "assets/sample_xray.png",
        chatbotLog: [
            { sender: "bot", text: "Hello Marcus, I have reviewed your Chest X-ray. The AI model has detected signs of Cardiomegaly (86.7% confidence)." }
        ],
        doctorNotes: "",
        doctorSignature: "",
        isApproved: false,
        riskScore: 86.7
    },
    {
        id: "RPT-1240",
        patientName: "Elena Rostova",
        patientEmail: "elena.r@example.com",
        date: "2026-06-12 10:05",
        scanType: "Cardiac MRI",
        modelUsed: "DenseNet121",
        confidence: 98.1,
        status: "Normal",
        anomalies: [],
        imageSrc: "assets/sample_mri.png",
        chatbotLog: [],
        doctorNotes: "",
        doctorSignature: "",
        isApproved: false,
        riskScore: 1.9 // Low risk
    }
];

// App State Management
class AppState {
    constructor() {
        this.currentUser = null;
        this.reports = [];
        this.activeHFModelImage = "vit";
        this.activeHFModelNLP = "biogpt";
        
        // Scan State
        this.uploadedImageSrc = null;
        this.uploadedImageName = null;
        this.selectedScanType = "ECG";
        
        // Active session simulation
        this.currentReport = null;
        this.chatMessages = [];
        
        // Active selected review report (for Doctor Dashboard)
        this.selectedReviewReport = null;

        // Settings State
        this.showProfileSetting = true;
        this.showReportsSetting = true;
        this.themeAccentSetting = "cyan";
        this.laserSpeedSetting = "medium";
    }

    init() {
        // Load or initialize data store
        if (!localStorage.getItem("cardio_ai_seeded")) {
            localStorage.setItem("cardio_ai_reports", JSON.stringify(SEED_REPORTS));
            localStorage.setItem("cardio_ai_seeded", "true");
        }
        
        this.reports = JSON.parse(localStorage.getItem("cardio_ai_reports")) || [];

        // Load Settings
        this.showProfileSetting = localStorage.getItem("setting_show_profile") !== "false";
        this.showReportsSetting = localStorage.getItem("setting_show_reports") !== "false";
        this.themeAccentSetting = localStorage.getItem("setting_theme_accent") || "cyan";
        this.laserSpeedSetting = localStorage.getItem("setting_laser_speed") || "medium";
        this.applySettings();
        
        // Sync theme dropdowns
        const headerSel = document.getElementById("header-theme-select");
        if (headerSel) headerSel.value = this.themeAccentSetting;
        const settingSel = document.getElementById("setting-theme-select");
        if (settingSel) settingSel.value = this.themeAccentSetting;
        
        // Load active session if user logged in previously
        const storedUser = localStorage.getItem("cardio_ai_user");
        if (storedUser) {
            this.currentUser = JSON.parse(storedUser);
            this.updateNavUI();
            if (this.currentUser.role === "patient") {
                this.renderUserProfile();
            }
        } else {
            this.switchPage("landing-page");
        }
    }

    saveReports() {
        localStorage.setItem("cardio_ai_reports", JSON.stringify(this.reports));
    }

    login(email, password, role, age, gender, height, weight, bloodType) {
        // Password validation
        if (role === "patient") {
            if (email === "patient@hearthome.ai" && password !== "patient123") {
                alert("Incorrect password for patient@hearthome.ai. Hint: patient123");
                return false;
            }
            if (!password || password.length < 6) {
                alert("Password must be at least 6 characters for security.");
                return false;
            }
        } else if (role === "doctor") {
            if (!password || password.length < 6) {
                alert("Doctor password must be at least 6 characters.");
                return false;
            }
        }

        let name = "Guest User";
        if (role === "patient") {
            name = email.split('@')[0];
            name = name.charAt(0).toUpperCase() + name.slice(1);
        } else if (role === "doctor") {
            name = "Dr. " + (email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1));
        }

        this.currentUser = { 
            email, 
            role, 
            name,
            age: role === "patient" ? age : undefined,
            gender: role === "patient" ? gender : undefined,
            height: role === "patient" ? height : undefined,
            weight: role === "patient" ? weight : undefined,
            bloodType: role === "patient" ? bloodType : undefined
        };
        localStorage.setItem("cardio_ai_user", JSON.stringify(this.currentUser));
        
        this.updateNavUI();
        
        if (role === "patient") {
            this.renderUserProfile();

            // Sync checkboxes
            const profCheck = document.getElementById("setting-show-profile-checkbox");
            const rptsCheck = document.getElementById("setting-show-reports-checkbox");
            const themeSel = document.getElementById("setting-theme-select");
            const speedSel = document.getElementById("setting-laser-speed-select");
            
            if (profCheck) profCheck.checked = this.showProfileSetting;
            if (rptsCheck) rptsCheck.checked = this.showReportsSetting;
            if (themeSel) themeSel.value = this.themeAccentSetting;
            if (speedSel) speedSel.value = this.laserSpeedSetting;

            this.applySettings();

            this.switchPage("patient-page");
            this.resetPatientScanForm();
            this.renderPatientHistory();
        } else if (role === "doctor") {
            this.switchPage("doctor-page");
            this.renderDoctorQueue();
        }
        return true;
    }

    logout() {
        this.currentUser = null;
        localStorage.removeItem("cardio_ai_user");
        this.updateNavUI();
        this.switchPage("landing-page");
    }

    quickFill(role) {
        const emailInput = document.getElementById("auth-email-input");
        const passInput = document.getElementById("auth-pass-input");
        if (role === "patient") {
            emailInput.value = "patient@hearthome.ai";
            passInput.value = "patient123";
            
            const ageInput = document.getElementById("auth-age-input");
            const genderSelect = document.getElementById("auth-gender-select");
            const heightInput = document.getElementById("auth-height-input");
            const weightInput = document.getElementById("auth-weight-input");
            const bloodSelect = document.getElementById("auth-blood-select");
            
            if (ageInput) ageInput.value = "34";
            if (genderSelect) genderSelect.value = "Female";
            if (heightInput) heightInput.value = "175";
            if (weightInput) weightInput.value = "72";
            if (bloodSelect) bloodSelect.value = "O+";
        } else if (role === "doctor") {
            emailInput.value = "doctor@hearthome.ai";
            passInput.value = "doctor123";
        }
    }

    toggleSetting(type) {
        if (type === "profile") {
            const checkbox = document.getElementById("setting-show-profile-checkbox");
            this.showProfileSetting = checkbox ? checkbox.checked : !this.showProfileSetting;
            localStorage.setItem("setting_show_profile", this.showProfileSetting);
        } else if (type === "reports") {
            const checkbox = document.getElementById("setting-show-reports-checkbox");
            this.showReportsSetting = checkbox ? checkbox.checked : !this.showReportsSetting;
            localStorage.setItem("setting_show_reports", this.showReportsSetting);
        }
        this.applySettings();
    }

    applySettings() {
        const profileCard = document.getElementById("dashboard-profile-card");
        if (profileCard) {
            profileCard.style.display = this.showProfileSetting ? "block" : "none";
        }
        
        const reportsSection = document.getElementById("dashboard-history-section");
        if (reportsSection) {
            reportsSection.style.display = this.showReportsSetting ? "block" : "none";
        }

        if (this.themeAccentSetting === "cyan") {
            document.documentElement.style.setProperty('--accent-cyan', '#00f2fe');
            document.documentElement.style.setProperty('--accent-cyan-glow', 'rgba(0, 242, 254, 0.35)');
        } else {
            // Set AI Cyan values to Crimson variables to render in Cardiology Crimson
            document.documentElement.style.setProperty('--accent-cyan', '#ff2d55');
            document.documentElement.style.setProperty('--accent-cyan-glow', 'rgba(255, 45, 85, 0.35)');
        }
    }

    changeThemeAccent(val) {
        this.themeAccentSetting = val;
        localStorage.setItem("setting_theme_accent", val);
        this.applySettings();
        
        // Synchronize both theme selector dropdowns
        const headerSel = document.getElementById("header-theme-select");
        const settingSel = document.getElementById("setting-theme-select");
        if (headerSel) headerSel.value = val;
        if (settingSel) settingSel.value = val;
    }

    changeLaserSpeed(val) {
        this.laserSpeedSetting = val;
        localStorage.setItem("setting_laser_speed", val);
    }

    wipeDatabase() {
        if (confirm("Are you sure you want to wipe the local diagnostic database? This will restore pre-seeded patient scans.")) {
            localStorage.removeItem("cardio_ai_reports");
            localStorage.removeItem("cardio_ai_seeded");
            localStorage.removeItem("cardio_ai_user");
            alert("Diagnostic cache wiped. Reloading dashboard...");
            window.location.reload();
        }
    }

    switchPage(pageId) {
        document.querySelectorAll(".page-section").forEach(sec => {
            sec.classList.remove("active-section");
        });
        
        const targetPage = document.getElementById(pageId);
        if (targetPage) {
            targetPage.classList.add("active-section");
        }
        
        // Update nav links styling
        document.querySelectorAll(".nav-item").forEach(item => {
            const pageLink = item.getAttribute("data-page");
            if (pageLink === pageId) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
        });

        // Hide/show sections depending on login status
        const loginBtn = document.getElementById("nav-login-btn");
        const logoutBtn = document.getElementById("nav-logout-btn");
        const patientLink = document.getElementById("nav-patient-link");
        const doctorLink = document.getElementById("nav-doctor-link");
        const settingsLink = document.getElementById("nav-settings-link");

        if (this.currentUser) {
            loginBtn.style.display = "none";
            logoutBtn.style.display = "inline-flex";
            
            if (this.currentUser.role === "patient") {
                patientLink.style.display = "inline-flex";
                doctorLink.style.display = "none";
                settingsLink.style.display = "inline-flex";
            } else if (this.currentUser.role === "doctor") {
                patientLink.style.display = "none";
                doctorLink.style.display = "inline-flex";
                settingsLink.style.display = "none";
            }
        } else {
            loginBtn.style.display = "inline-flex";
            logoutBtn.style.display = "none";
            patientLink.style.display = "none";
            doctorLink.style.display = "none";
            settingsLink.style.display = "none";
        }

        window.scrollTo(0, 0);
    }

    updateNavUI() {
        const badgeContainer = document.getElementById("nav-user-badge-container");
        if (this.currentUser) {
            const roleClass = this.currentUser.role === "patient" ? "badge-role-patient" : "badge-role-doctor";
            const iconClass = this.currentUser.role === "patient" ? "fa-user-injured" : "fa-user-md";
            badgeContainer.innerHTML = `
                <div class="user-badge ${roleClass}">
                    <i class="fas ${iconClass}"></i>
                    <span>${this.currentUser.name}</span>
                </div>
            `;
        } else {
            badgeContainer.innerHTML = "";
        }
    }

    renderUserProfile() {
        if (!this.currentUser || this.currentUser.role !== "patient") return;
        
        const name = this.currentUser.name;
        const email = this.currentUser.email;
        const age = this.currentUser.age || "34";
        const gender = this.currentUser.gender || "Female";
        const height = this.currentUser.height || "175";
        const weight = this.currentUser.weight || "72";
        const bloodType = this.currentUser.bloodType || "O+";
        
        // Dashboard Card
        const dashName = document.getElementById("dash-profile-name");
        const dashEmail = document.getElementById("dash-profile-email");
        const dashAge = document.getElementById("dash-profile-age");
        const dashGender = document.getElementById("dash-profile-gender");
        const dashHeight = document.getElementById("dash-profile-height");
        const dashWeight = document.getElementById("dash-profile-weight");
        const dashBlood = document.getElementById("dash-profile-blood");
        
        if (dashName) dashName.innerText = name;
        if (dashEmail) dashEmail.innerText = email;
        if (dashAge) dashAge.innerText = age + " yrs";
        if (dashGender) dashGender.innerText = gender;
        if (dashHeight) dashHeight.innerText = height + " cm";
        if (dashWeight) dashWeight.innerText = weight + " kg";
        if (dashBlood) dashBlood.innerText = bloodType;
        
        // Settings Panel
        const profName = document.getElementById("setting-profile-name");
        const profEmail = document.getElementById("setting-profile-email");
        const profAge = document.getElementById("setting-profile-age");
        const profGender = document.getElementById("setting-profile-gender");
        const profHeight = document.getElementById("setting-profile-height");
        const profWeight = document.getElementById("setting-profile-weight");
        const profBlood = document.getElementById("setting-profile-blood");
        
        if (profName) profName.innerText = name;
        if (profEmail) profEmail.innerText = email;
        if (profAge) profAge.innerText = age + " yrs";
        if (profGender) profGender.innerText = gender;
        if (profHeight) profHeight.innerText = height;
        if (profWeight) profWeight.innerText = weight;
        if (profBlood) profBlood.innerText = bloodType;
    }

    // Reset patient scan panel
    resetPatientScanForm() {
        this.uploadedImageSrc = null;
        this.uploadedImageName = null;
        this.currentReport = null;
        this.chatMessages = [];
        
        document.getElementById("upload-dropzone-container").style.display = "block";
        document.getElementById("prediction-viewer-container").classList.remove("active-viewer");
        document.getElementById("results-card-container").style.display = "none";
        document.getElementById("chatbot-card-container").style.display = "none";
        
        const timeVal = document.getElementById("result-submitted-time-val");
        if (timeVal) timeVal.innerText = "--:--";
        
        // Clear canvases
        const mainCanvas = document.getElementById("scanner-canvas-el");
        const heatCanvas = document.getElementById("heatmap-overlay-canvas-el");
        const ctx1 = mainCanvas.getContext("2d");
        const ctx2 = heatCanvas.getContext("2d");
        ctx1.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
        ctx2.clearRect(0, 0, heatCanvas.width, heatCanvas.height);

        document.getElementById("scanner-progress-bar-el").style.width = "0%";
    }

    // Render patient's previous scans
    renderPatientHistory() {
        if (!this.currentUser || this.currentUser.role !== "patient") return;
        
        const historyTableBody = document.getElementById("history-table-body");
        historyTableBody.innerHTML = "";
        
        // Filter reports belonging to current simulated patient
        const patientReports = this.reports.filter(r => r.patientEmail === this.currentUser.email);
        
        if (patientReports.length === 0) {
            historyTableBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">
                        No previous medical scans or analysis reports found. Run an AI analysis above to begin.
                    </td>
                </tr>
            `;
            return;
        }

        patientReports.forEach(report => {
            const statusClass = report.status === "Normal" ? "diagnosis-badge normal" : "diagnosis-badge disease";
            const reviewStatusClass = report.isApproved ? "status-badge approved" : "status-badge pending";
            const reviewText = report.isApproved ? "Approved & Signed" : "Awaiting Review";
            const approvalAction = report.isApproved ? 
                `<button class="glass-button" onclick="appState.viewReport('${report.id}')"><i class="fas fa-file-invoice"></i> View Report</button>` : 
                `<span style="color: var(--text-muted); font-size:12px;">Review Pending</span>`;
                
            const row = document.createElement("tr");
            row.innerHTML = `
                <td style="font-weight:600;">${report.id}</td>
                <td>${report.date}</td>
                <td><span class="scan-model-badge">${report.scanType}</span></td>
                <td>${report.modelUsed}</td>
                <td><span class="${statusClass}">${report.status}</span></td>
                <td><strong style="color: var(--accent-cyan);">${report.confidence.toFixed(1)}%</strong></td>
                <td><span class="${reviewStatusClass}">${reviewText}</span></td>
                <td>${approvalAction}</td>
            `;
            historyTableBody.appendChild(row);
        });
    }

    // Render Doctor Dashboard Queue
    renderDoctorQueue() {
        if (!this.currentUser || this.currentUser.role !== "doctor") return;

        const queueContainer = document.getElementById("doctor-queue-list");
        queueContainer.innerHTML = "";

        // Sort reports: Unapproved first, then by risk score descending
        const sortedReports = [...this.reports].sort((a, b) => {
            if (a.isApproved !== b.isApproved) {
                return a.isApproved ? 1 : -1; // Unapproved first
            }
            return b.riskScore - a.riskScore; // High risk first
        });

        if (sortedReports.length === 0) {
            queueContainer.innerHTML = `<p style="color:var(--text-muted); text-align:center; padding:20px;">No patient scans in the database queue.</p>`;
            return;
        }

        sortedReports.forEach(report => {
            const activeClass = (this.selectedReviewReport && this.selectedReviewReport.id === report.id) ? "active-item" : "";
            
            let riskClass = "low";
            let riskLabel = "Low Risk";
            if (report.status === "Heart Disease Detected") {
                if (report.confidence >= 90) {
                    riskClass = "high";
                    riskLabel = "High Risk";
                } else {
                    riskClass = "medium";
                    riskLabel = "Moderate Risk";
                }
            }

            const item = document.createElement("div");
            item.className = `queue-item ${activeClass}`;
            item.onclick = () => this.selectQueueReport(report.id);
            item.innerHTML = `
                <div class="queue-item-header">
                    <span class="queue-item-name">${report.patientName}</span>
                    <span class="queue-item-risk ${riskClass}">${riskLabel}</span>
                </div>
                <div class="queue-item-meta">
                    <span>ID: ${report.id} | ${report.scanType}</span>
                    <span>${report.date}</span>
                </div>
                <div style="margin-top: 6px; font-size: 11px; display: flex; justify-content: space-between; align-items: center;">
                    <span style="color: var(--text-muted);">${report.modelUsed}</span>
                    ${report.isApproved ? 
                        `<span style="color:var(--accent-green);"><i class="fas fa-check-circle"></i> Approved</span>` : 
                        `<span style="color:#f59e0b;"><i class="fas fa-clock"></i> Pending Review</span>`
                    }
                </div>
            `;
            queueContainer.appendChild(item);
        });

        this.updateDoctorPortalDetails();
    }

    selectQueueReport(reportId) {
        this.selectedReviewReport = this.reports.find(r => r.id === reportId);
        this.renderDoctorQueue();
    }

    updateDoctorPortalDetails() {
        const portal = document.getElementById("doctor-review-portal");
        
        if (!this.selectedReviewReport) {
            portal.innerHTML = `
                <div class="empty-review-state glass-panel">
                    <i class="fas fa-file-medical-alt"></i>
                    <h3>Select a Patient Scan</h3>
                    <p>Click a clinical report in the queue to open the prediction viewer, patient chatbot logs, and approval portal.</p>
                </div>
            `;
            return;
        }

        const report = this.selectedReviewReport;
        const statusBadgeClass = report.status === "Normal" ? "diagnosis-badge normal" : "diagnosis-badge disease";
        const btnText = report.isApproved ? "Update Sign-Off" : "Approve & Sign Report";
        
        let logsContent = "";
        if (report.chatbotLog && report.chatbotLog.length > 0) {
            report.chatbotLog.forEach(log => {
                const senderLabel = log.sender === "bot" ? "AI Assistant" : "Patient";
                const senderClass = log.sender === "bot" ? "bot" : "user";
                logsContent += `
                    <div class="log-entry">
                        <span class="log-sender ${senderClass}">${senderLabel}:</span>
                        <span>"${log.text}"</span>
                    </div>
                `;
            });
        } else {
            logsContent = `<p style="color:var(--text-muted); font-style:italic;">No chatbot dialogue logs recorded for this patient scan.</p>`;
        }

        portal.innerHTML = `
            <div class="glass-panel" style="animation: fadeIn 0.3s ease;">
                <div class="review-header">
                    <div class="review-patient-info">
                        <h3>${report.patientName}</h3>
                        <p>Patient Email: ${report.patientEmail} | Report ID: <strong>${report.id}</strong></p>
                    </div>
                    <div>
                        <span class="scan-model-badge">${report.scanType}</span>
                    </div>
                </div>

                <div class="review-body" style="margin-top: 20px;">
                    <div class="review-image-card">
                        <canvas id="doctor-review-canvas" class="review-image" width="400" height="280"></canvas>
                    </div>
                    
                    <div class="review-details">
                        <div class="review-metric">
                            <span>Scan Date</span>
                            <span>${report.date}</span>
                        </div>
                        <div class="review-metric">
                            <span>Inference Model</span>
                            <span>${report.modelUsed}</span>
                        </div>
                        <div class="review-metric">
                            <span>AI Classification</span>
                            <span><span class="${statusBadgeClass}">${report.status}</span></span>
                        </div>
                        <div class="review-metric">
                            <span>AI Confidence</span>
                            <span style="color: var(--accent-cyan); font-weight:700;">${report.confidence.toFixed(1)}%</span>
                        </div>
                        <div class="review-metric" style="border-bottom:none;">
                            <span>Key Anomalies</span>
                            <span style="text-align: right;">${report.anomalies.join(", ") || "None Detected"}</span>
                        </div>
                    </div>

                    <div class="chatbot-logs-panel">
                        <div class="chatbot-logs-header">
                            <i class="fas fa-comments"></i> Patient Chatbot Log Transcript
                        </div>
                        <div class="chatbot-logs-content">
                            ${logsContent}
                        </div>
                    </div>
                </div>

                <div class="doctor-signoff-panel">
                    <h4><i class="fas fa-signature" style="color: var(--accent-crimson);"></i> Clinical Verification & Sign-Off Portal</h4>
                    
                    <div class="form-group" style="margin-bottom: 0;">
                        <label for="doctor-notes-input">Clinical Notes / Directives:</label>
                        <textarea id="doctor-notes-input" class="doctor-notes-textarea" placeholder="Enter clinical assessment, diagnostic adjustments, or prescription directives...">${report.doctorNotes || ""}</textarea>
                    </div>

                    <div class="signoff-controls-row">
                        <div class="signature-input-wrapper">
                            <label for="doctor-signature-input">Electronic Signature (e.g. Dr. Jane Smith, MD)</label>
                            <input type="text" id="doctor-signature-input" placeholder="Type name to sign..." value="${report.doctorSignature || ""}">
                        </div>

                        <div class="action-buttons-wrapper">
                            <button class="glass-button" onclick="appState.viewReport('${report.id}')">
                                <i class="fas fa-print"></i> PDF Report
                            </button>
                            <button class="primary-button" onclick="appState.signOffReport()">
                                <i class="fas fa-check-double"></i> ${btnText}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Render patient image on review canvas with heatmap
        const canvas = document.getElementById("doctor-review-canvas");
        const ctx = canvas.getContext("2d");
        const img = new Image();
        img.onload = function() {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            // Draw heatmap
            if (report.status === "Heart Disease Detected") {
                const heatPoints = [
                    { x: canvas.width * 0.45, y: canvas.height * 0.52, r: 40 },
                    { x: canvas.width * 0.52, y: canvas.height * 0.48, r: 25 }
                ];
                heatPoints.forEach(pt => {
                    const gradient = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pt.r);
                    gradient.addColorStop(0, "rgba(255, 45, 85, 0.7)");
                    gradient.addColorStop(0.3, "rgba(255, 140, 0, 0.4)");
                    gradient.addColorStop(1, "rgba(0, 242, 254, 0)");
                    ctx.fillStyle = gradient;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
                    ctx.fill();
                });
            }
        };
        img.src = report.imageSrc;
    }

    signOffReport() {
        if (!this.selectedReviewReport) return;
        
        const notes = document.getElementById("doctor-notes-input").value;
        const signature = document.getElementById("doctor-signature-input").value;

        if (!signature.trim()) {
            alert("Please provide an electronic signature to authorize this medical report.");
            return;
        }

        // Find index and update report
        const rIndex = this.reports.findIndex(r => r.id === this.selectedReviewReport.id);
        if (rIndex !== -1) {
            this.reports[rIndex].doctorNotes = notes;
            this.reports[rIndex].doctorSignature = signature;
            this.reports[rIndex].isApproved = true;
            this.saveReports();
            
            alert(`Medical Report ${this.selectedReviewReport.id} successfully reviewed, signed, and saved.`);
            this.renderDoctorQueue();
        }
    }

    // PDF Report Generator handler
    viewReport(reportId) {
        const report = this.reports.find(r => r.id === reportId);
        if (!report) return;

        // Build printable report markup
        const printContainer = document.getElementById("printable-report-container");
        
        let logItemsHTML = "";
        if (report.chatbotLog && report.chatbotLog.length > 0) {
            report.chatbotLog.forEach(log => {
                const senderName = log.sender === "bot" ? "AI Agent" : "Patient";
                logItemsHTML += `
                    <div class="print-log-item">
                        <strong>${senderName}:</strong> <span>"${log.text}"</span>
                    </div>
                `;
            });
        } else {
            logItemsHTML = `<p style="font-style:italic; color:#777;">No chatbot dialogue recorded.</p>`;
        }

        printContainer.innerHTML = `
            <div class="print-header">
                <div class="print-title-box">
                    <h1>AI-POWERED CARDIOLOGY ASSESSMENT REPORT</h1>
                    <div style="font-size:12px; color:#555;">Clinical Mock Diagnostic Platform | HEART HOME</div>
                </div>
                <div style="text-align:right; font-size:13px; line-height:1.4;">
                    <strong>Report ID:</strong> ${report.id}<br>
                    <strong>Issued:</strong> ${report.date}
                </div>
            </div>

            <table class="print-meta-table">
                <tr>
                    <td width="30%"><strong>Patient Name:</strong></td>
                    <td width="35%">${report.patientName}</td>
                    <td width="15%"><strong>Scan Type:</strong></td>
                    <td width="20%">${report.scanType}</td>
                </tr>
                <tr>
                    <td><strong>Email Address:</strong></td>
                    <td>${report.patientEmail}</td>
                    <td><strong>AI Engine:</strong></td>
                    <td>${report.modelUsed}</td>
                </tr>
            </table>

            <div class="print-section">
                <div class="print-section-title">AI Predictive Inference Analysis</div>
                <div class="print-grid-two">
                    <div class="print-results-box">
                        <div class="print-metric-row">
                            <strong>Diagnostic Status:</strong>
                            <strong style="color: ${report.status === 'Normal' ? '#10b981' : '#ff2d55'};">${report.status.toUpperCase()}</strong>
                        </div>
                        <div class="print-metric-row">
                            <strong>AI Model Inference Confidence:</strong>
                            <strong>${report.confidence.toFixed(1)}%</strong>
                        </div>
                        <div class="print-metric-row" style="border:none;">
                            <strong>Anomalies Classified:</strong>
                            <strong>${report.anomalies.join(', ') || 'None Detected'}</strong>
                        </div>
                    </div>
                    <div class="print-image-container">
                        <div style="font-size:10px; color:#666; margin-bottom:4px;">Diagnostic Scan with Attention Heatmap Overlay</div>
                        <img src="${report.imageSrc}" alt="Scan Image">
                    </div>
                </div>
            </div>

            <div class="print-section">
                <div class="print-section-title">Patient AI Chatbot Dialog Transcript</div>
                <div class="print-chat-logs">
                    ${logItemsHTML}
                </div>
            </div>

            <div class="print-section">
                <div class="print-section-title">Clinical Validation & Notes</div>
                <div style="min-height: 80px; padding: 12px; border:1px solid #ddd; background:#fafafa; font-size:13px; line-height:1.5;">
                    ${report.doctorNotes || "Awaiting clinical notes from the reviewing cardiologist."}
                </div>
            </div>

            <div class="print-signatures-container">
                <div class="print-signature-block">
                    <div class="print-signature-value">HEARTHOME-ENGINE-SIGN</div>
                    <div class="print-signature-line">Authorized AI System Signature</div>
                </div>
                <div class="print-signature-block">
                    <div class="print-signature-value">${report.doctorSignature || '_______________________'}</div>
                    <div class="print-signature-line">Reviewing Cardiologist Signature</div>
                </div>
            </div>

            <div class="print-disclaimer">
                <strong>CRITICAL MEDICAL DISCLAIMER:</strong> This is a simulation mockup report generated for presentation, research, and development. 
                The AI inference scans, attention heatmaps, chatbot conversation models, and clinical sign-offs are mocked. 
                Do not make treatment decisions based on this document.
            </div>
        `;

        // Wait short delay to ensure rendering, then trigger print
        setTimeout(() => {
            window.print();
        }, 300);
    }
}

// Initialise Global State
const appState = new AppState();

// Setup Image Scanning and canvas drawings
function handleFileDrop(e) {
    e.preventDefault();
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
        processUploadedImage(files[0]);
    }
}

function processUploadedImage(file) {
    if (!file.type.match("image.*")) {
        alert("Unsupported file format. Please upload a medical scan image (JPEG, PNG, WEBP).");
        return;
    }
    
    // File Size validation: 4MB limit
    if (file.size > 4 * 1024 * 1024) {
        alert("File size exceeds 4MB limit.");
        return;
    }

    const reader = new FileReader();
    reader.onload = function(e) {
        appState.uploadedImageSrc = e.target.result;
        appState.uploadedImageName = file.name;
        loadScannerImage(e.target.result);
    };
    reader.readAsDataURL(file);
}

function processSampleCard(imagePath, category) {
    appState.uploadedImageSrc = imagePath;
    appState.uploadedImageName = imagePath.split("/").pop();
    appState.selectedScanType = category;
    
    // Select category dropdown option
    document.getElementById("scan-category-select").value = category;
    
    loadScannerImage(imagePath);
}

function loadScannerImage(src) {
    document.getElementById("upload-dropzone-container").style.display = "none";
    document.getElementById("prediction-viewer-container").classList.add("active-viewer");
    document.getElementById("results-card-container").style.display = "none";
    document.getElementById("chatbot-card-container").style.display = "none";

    const canvas = document.getElementById("scanner-canvas-el");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    
    img.onload = function() {
        // Adjust canvas aspect ratio
        canvas.height = canvas.width * (img.height / img.width);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Reset progress and heatmap overlays
        document.getElementById("scanner-progress-bar-el").style.width = "0%";
        document.getElementById("heatmap-overlay-canvas-el").getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    };
    img.src = src;
}

// Predict Scan Engine Simulation
function runPredictiveScanning() {
    if (!appState.uploadedImageSrc) {
        alert("Please upload a medical scan or select a sample image.");
        return;
    }

    const laser = document.getElementById("scan-laser-line-el");
    laser.classList.add("scanning");
    
    // Set laser speed animation
    if (appState.laserSpeedSetting === "fast") {
        laser.style.animationDuration = "1.0s";
    } else if (appState.laserSpeedSetting === "slow") {
        laser.style.animationDuration = "4.0s";
    } else {
        laser.style.animationDuration = "2.0s";
    }
    
    const progressEl = document.getElementById("scanner-progress-bar-el");
    const statusText = document.getElementById("scanner-status-text");
    const runBtn = document.getElementById("run-scan-btn");
    
    runBtn.disabled = true;
    statusText.innerHTML = `<span class="dot scanning-pulse"></span> Running AI Inference...`;
    
    // Set scan interval speed
    let scanDelay = 120;
    if (appState.laserSpeedSetting === "fast") scanDelay = 60;
    if (appState.laserSpeedSetting === "slow") scanDelay = 240;

    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 8) + 4;
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            
            // Finish Scan
            laser.classList.remove("scanning");
            progressEl.style.width = "100%";
            runBtn.disabled = false;
            statusText.innerText = "Inference Completed";
            
            completeScanPrediction();
        } else {
            progressEl.style.width = `${progress}%`;
        }
    }, scanDelay);
}

function completeScanPrediction() {
    // Generate prediction based on selected categories and HF models selected
    const category = document.getElementById("scan-category-select").value;
    const modelDropdown = document.getElementById("scan-model-select").value;
    
    // Choose model tag
    let modelName = "ViT (Vision Transformer)";
    if (modelDropdown === "resnet") modelName = "ResNet-50";
    if (modelDropdown === "densenet") modelName = "DenseNet121";

    let status = "Normal";
    let confidence = 85.0 + Math.random() * 14.5;
    let anomalies = [];
    let riskScore = 2.0;

    // ECG predictions
    if (category === "ECG") {
        if (Math.random() > 0.35) { // 65% chance of abnormality for demo purposes
            status = "Heart Disease Detected";
            anomalies = Math.random() > 0.5 ? ["Arrhythmia"] : ["Arrhythmia", "Myocardial Infarction Indicator"];
            riskScore = confidence;
        }
    } 
    // X-Ray predictions
    else if (category === "Chest X-ray") {
        if (Math.random() > 0.4) {
            status = "Heart Disease Detected";
            anomalies = ["Cardiomegaly (Enlarged Heart)"];
            riskScore = confidence;
        }
    } 
    // MRI/CT predictions
    else if (category === "Cardiac MRI" || category === "CT Scan") {
        if (Math.random() > 0.45) {
            status = "Heart Disease Detected";
            anomalies = ["Coronary Artery Disease", "Myocardial Ischemia"];
            riskScore = confidence;
        }
    }

    // Build prediction report object
    const rptId = "RPT-" + Math.floor(1000 + Math.random() * 9000);
    const dateObj = new Date();
    const dateStr = dateObj.getFullYear() + "-" + 
                    String(dateObj.getMonth() + 1).padStart(2, '0') + "-" + 
                    String(dateObj.getDate()).padStart(2, '0') + " " + 
                    String(dateObj.getHours()).padStart(2, '0') + ":" + 
                    String(dateObj.getMinutes()).padStart(2, '0');

    const newReport = {
        id: rptId,
        patientName: appState.currentUser ? appState.currentUser.name : "Guest Patient",
        patientEmail: appState.currentUser ? appState.currentUser.email : "guest@hearthome.ai",
        date: dateStr,
        scanType: category,
        modelUsed: modelName,
        confidence: confidence,
        status: status,
        anomalies: anomalies,
        imageSrc: appState.uploadedImageSrc,
        chatbotLog: [],
        doctorNotes: "",
        doctorSignature: "",
        isApproved: false,
        riskScore: riskScore
    };

    appState.currentReport = newReport;
    
    // Draw heatmap overlay
    drawAttentionHeatmap(status === "Heart Disease Detected");
    
    // Render Results Cards
    renderScanResults(newReport);
    
    // Open Chatbot and pre-load greeting
    initiateMedicalChatbot(newReport);

    // Save report in storage
    appState.reports.push(newReport);
    appState.saveReports();
    appState.renderPatientHistory();
}

function drawAttentionHeatmap(hasAnomaly) {
    const canvas = document.getElementById("heatmap-overlay-canvas-el");
    const mainCanvas = document.getElementById("scanner-canvas-el");
    canvas.height = mainCanvas.height;
    
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!hasAnomaly) return; // normal scans have no attention heatmap nodes

    // Draw multi-layered radial gradients simulating ViT attention bounds
    const attentionPoints = [
        { x: canvas.width * 0.45, y: canvas.height * 0.52, r: canvas.width * 0.12 },
        { x: canvas.width * 0.52, y: canvas.height * 0.48, r: canvas.width * 0.08 }
    ];

    attentionPoints.forEach(pt => {
        const gradient = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pt.r);
        gradient.addColorStop(0, "rgba(255, 45, 85, 0.7)");
        gradient.addColorStop(0.3, "rgba(255, 140, 0, 0.45)");
        gradient.addColorStop(1, "rgba(0, 242, 254, 0)");
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
    });
}

function renderScanResults(report) {
    document.getElementById("results-card-container").style.display = "block";
    
    const diagBadge = document.getElementById("result-diagnosis-badge");
    const confVal = document.getElementById("result-confidence-val");
    const statusVal = document.getElementById("result-status-val");
    const anomaliesBox = document.getElementById("result-anomalies-box");

    if (report.status === "Normal") {
        diagBadge.className = "diagnosis-badge normal";
        diagBadge.innerText = "NORMAL SCAN";
        statusVal.className = "metric-value cyan-txt";
        statusVal.innerText = "Normal Dynamics";
    } else {
        diagBadge.className = "diagnosis-badge disease";
        diagBadge.innerText = "HEART DISEASE DETECTED";
        statusVal.className = "metric-value crimson-txt";
        statusVal.innerText = "Cardiac Anomalies";
    }

    confVal.innerText = `${report.confidence.toFixed(2)}%`;
    
    const timeVal = document.getElementById("result-submitted-time-val");
    if (timeVal) {
        timeVal.innerText = report.date;
    }
    
    // Render anomalies
    const tagsBox = document.getElementById("result-anomalies-tags");
    tagsBox.innerHTML = "";
    if (report.anomalies.length > 0) {
        anomaliesBox.style.display = "block";
        report.anomalies.forEach(anomaly => {
            const tag = document.createElement("span");
            tag.className = "anomaly-tag";
            tag.innerText = anomaly;
            tagsBox.appendChild(tag);
        });
    } else {
        anomaliesBox.style.display = "none";
    }
}

// AI Chatbot NLP Dialog Engine Simulation
function initiateMedicalChatbot(report) {
    document.getElementById("chatbot-card-container").style.display = "flex";
    
    // Set NLP Model badge name
    const nlpLabel = document.getElementById("active-nlp-model-label");
    nlpLabel.innerText = appState.activeHFModelNLP === "biogpt" ? "BioGPT Model" : "MedAlpaca NLP";

    // Setup bot introductory greetings referencing results
    appState.chatMessages = [];
    
    let greetText = "";
    if (report.status === "Normal") {
        greetText = `Hello! I am the simulated ${nlpLabel.innerText} medical bot. I've reviewed your ${report.scanType} scan results. Everything appears normal with a high confidence level of ${report.confidence.toFixed(1)}%. How can I help you today?`;
    } else {
        const primaryAnomaly = report.anomalies[0] || "abnormalities";
        greetText = `Hello. I am the simulated ${nlpLabel.innerText} cardiologist assistant. I see your ${report.scanType} indicates potential ${primaryAnomaly} (confidence: ${report.confidence.toFixed(1)}%). Let's discuss these findings. What would you like to ask?`;
    }

    appState.chatMessages.push({ sender: "bot", text: greetText, time: getFormattedTime() });
    
    // Sync to Report Logs
    report.chatbotLog = appState.chatMessages;
    appState.saveReports();

    renderChatMessages();
}

function renderChatMessages() {
    const list = document.getElementById("chatbot-messages-list");
    list.innerHTML = "";

    appState.chatMessages.forEach(msg => {
        const bubble = document.createElement("div");
        bubble.className = `chat-bubble ${msg.sender}`;
        bubble.innerHTML = `
            ${msg.text}
            <span class="timestamp">${msg.time}</span>
        `;
        list.appendChild(bubble);
    });

    // Scroll to bottom
    list.scrollTop = list.scrollHeight;
}

function getFormattedTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ":" + String(d.getMinutes()).padStart(2, '0');
}

// User message submission
function sendChatMessage(text) {
    const userText = text || document.getElementById("chat-input-el").value;
    if (!userText.trim()) return;

    // Add user message
    appState.chatMessages.push({ sender: "user", text: userText, time: getFormattedTime() });
    document.getElementById("chat-input-el").value = "";
    renderChatMessages();

    // Trigger typing loader bubble
    const messagesList = document.getElementById("chatbot-messages-list");
    const typingBubble = document.createElement("div");
    typingBubble.id = "chat-typing-loader";
    typingBubble.className = "typing-bubble";
    typingBubble.innerHTML = `
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
    `;
    messagesList.appendChild(typingBubble);
    messagesList.scrollTop = messagesList.scrollHeight;

    // Simulate model thinking lag (1.5 seconds)
    setTimeout(() => {
        // Remove typing bubble
        const loader = document.getElementById("chat-typing-loader");
        if (loader) loader.remove();

        const botReply = generateNLPBotReply(userText);
        appState.chatMessages.push({ sender: "bot", text: botReply, time: getFormattedTime() });
        
        // Sync log with reports
        if (appState.currentReport) {
            appState.currentReport.chatbotLog = appState.chatMessages;
            
            // Update in report list
            const index = appState.reports.findIndex(r => r.id === appState.currentReport.id);
            if (index !== -1) {
                appState.reports[index].chatbotLog = appState.chatMessages;
                appState.saveReports();
            }
        }
        
        renderChatMessages();
    }, 1200);
}

function generateNLPBotReply(query) {
    const input = query.toLowerCase();
    
    // Disclaimers based on chosen NLP Model
    const disclaimer = appState.activeHFModelNLP === "biogpt" ? 
        "<br><br><em>(BioGPT: Context-aware biomedical language model suggestion. Consult a physician.)</em>" : 
        "<br><br><em>(MedAlpaca: Medical instruct-tuned response. Always review with a doctor.)</em>";

    // Response mappings based on keywords
    if (input.includes("explain") || input.includes("result") || input.includes("what does it mean")) {
        if (!appState.currentReport || appState.currentReport.status === "Normal") {
            return "Your scan does not show indicators of common structural cardiovascular conditions, but you should always review clinical parameters with a physician." + disclaimer;
        } else {
            const anomaliesStr = appState.currentReport.anomalies.join(" and ");
            return `The AI model detected features aligned with ${anomaliesStr}. Arrhythmia is an irregular heart rhythm, while Myocardial Infarction indicators denote possible cardiac muscle strain or restricted blood flow.` + disclaimer;
        }
    }

    if (input.includes("precaution") || input.includes("what should i do") || input.includes("prevent")) {
        return "Precautions include: 1. Restricting intense physical workouts. 2. Avoiding triggers like caffeine, alcohol, and excessive stress. 3. Taking prescribed medications. Seek immediate professional diagnosis." + disclaimer;
    }

    if (input.includes("doctor") || input.includes("cardiologist") || input.includes("should i see")) {
        return "Yes, highly recommended. The AI predictive classification is designed for screening support, not clinical determination. Please schedule an appointment with a cardiologist to review these indicators." + disclaimer;
    }

    if (input.includes("diet") || input.includes("eat") || input.includes("food")) {
        return "A heart-healthy diet comprises leafy greens, berries, whole grains, and fatty fish high in omega-3. Reduce sodium, saturated fats, and processed sugars to control blood pressure and cholesterol." + disclaimer;
    }

    if (input.includes("exercise") || input.includes("workout") || input.includes("run")) {
        if (appState.currentReport && appState.currentReport.status !== "Normal") {
            return "Since your scan shows cardiac abnormalities, we advise against heavy weightlifting or high-intensity cardio until cleared by a doctor. Focus on light walking." + disclaimer;
        }
        return "For heart health, the AHA recommends at least 150 minutes of moderate aerobic exercise (like brisk walking) per week, coupled with light muscle strengthening." + disclaimer;
    }

    if (input.includes("chest pain") || input.includes("angina") || input.includes("symptoms")) {
        return "<strong>Warning:</strong> If you are experiencing sudden, severe chest pain radiating to your jaw or left arm, along with shortness of breath, please call emergency services (911) immediately." + disclaimer;
    }

    if (input.includes("dataset") || input.includes("recommend datasets") || input.includes("train")) {
        return "For training cardiology models: 1. <strong>MIT-BIH Arrhythmia Database</strong> (ECGs). 2. <strong>NIH Chest X-ray Dataset</strong> (100k+ images). 3. <strong>MURA Dataset</strong> for muscular assessments. You can review metadata in our Landing Page." + disclaimer;
    }

    // Default reply
    return "Thank you for asking. Based on your current clinical file, I advise documenting all symptoms and sharing this scanned report history with a cardiologist. Do you have any other questions regarding diet or precautions?" + disclaimer;
}

// Hugging Face model hub click selections
function selectHFModel(modelId, type) {
    if (type === "image") {
        appState.activeHFModelImage = modelId;
        
        // Update selection UI
        document.querySelectorAll(".model-hub-image-card").forEach(card => {
            if (card.getAttribute("data-model") === modelId) {
                card.classList.add("selected-model");
                card.querySelector(".model-radio").checked = true;
            } else {
                card.classList.remove("selected-model");
            }
        });

        // Sync to scanner selection dropdown
        const scannerSelect = document.getElementById("scan-model-select");
        if (scannerSelect) scannerSelect.value = modelId;

    } else if (type === "nlp") {
        appState.activeHFModelNLP = modelId;

        // Update selection UI
        document.querySelectorAll(".model-hub-nlp-card").forEach(card => {
            if (card.getAttribute("data-model") === modelId) {
                card.classList.add("selected-model");
                card.querySelector(".model-radio").checked = true;
            } else {
                card.classList.remove("selected-model");
            }
        });
    }
}

// Window load listeners
window.addEventListener("DOMContentLoaded", () => {
    appState.init();
    
    // Bind navigation actions
    document.querySelectorAll(".nav-item").forEach(item => {
        item.addEventListener("click", () => {
            const page = item.getAttribute("data-page");
            appState.switchPage(page);
        });
    });

    // Modal control actions
    const authModal = document.getElementById("auth-modal-overlay");
    const openAuthBtn = document.getElementById("nav-login-btn");
    const closeAuthBtn = document.getElementById("close-auth-modal-btn");

    openAuthBtn.addEventListener("click", () => authModal.classList.add("active-modal"));
    closeAuthBtn.addEventListener("click", () => authModal.classList.remove("active-modal"));
    
    // Auth role toggler
    let selectedAuthRole = "patient";
    const patientToggle = document.getElementById("role-toggle-patient");
    const doctorToggle = document.getElementById("role-toggle-doctor");
    const emailInput = document.getElementById("auth-email-input");
    const credentialsBox = document.getElementById("one-click-login-box-container");
    const patientFields = document.getElementById("patient-auth-fields");
    const ageInput = document.getElementById("auth-age-input");
    const heightInput = document.getElementById("auth-height-input");
    const weightInput = document.getElementById("auth-weight-input");

    patientToggle.addEventListener("click", () => {
        selectedAuthRole = "patient";
        patientToggle.classList.add("active-role");
        doctorToggle.classList.remove("active-role");
        emailInput.value = "patient@hearthome.ai";
        document.getElementById("auth-pass-input").value = "";
        
        // Show patient parameter fields and enable validation
        if (patientFields) patientFields.style.display = "block";
        if (ageInput) ageInput.required = true;
        if (heightInput) heightInput.required = true;
        if (weightInput) weightInput.required = true;

        credentialsBox.innerHTML = `
            <h4>Quick Fill Demo Account:</h4>
            <div class="one-click-links">
                <span class="one-click-link" onclick="appState.quickFill('patient')">
                    <i class="fas fa-sign-in-alt"></i> patient@hearthome.ai (Patient View)
                </span>
            </div>
        `;
    });

    doctorToggle.addEventListener("click", () => {
        selectedAuthRole = "doctor";
        doctorToggle.classList.add("active-role");
        patientToggle.classList.remove("active-role");
        emailInput.value = "doctor@hearthome.ai";
        document.getElementById("auth-pass-input").value = "";
        
        // Hide patient parameter fields and disable validation
        if (patientFields) patientFields.style.display = "none";
        if (ageInput) ageInput.required = false;
        if (heightInput) heightInput.required = false;
        if (weightInput) weightInput.required = false;

        credentialsBox.innerHTML = `
            <h4>Quick Fill Demo Account:</h4>
            <div class="one-click-links">
                <span class="one-click-link" onclick="appState.quickFill('doctor')">
                    <i class="fas fa-sign-in-alt"></i> doctor@hearthome.ai (Doctor View)
                </span>
            </div>
        `;
    });

    // Form Submit
    const authForm = document.getElementById("auth-form-el");
    authForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = emailInput.value.trim();
        const password = document.getElementById("auth-pass-input").value;
        if (email) {
            let loggedIn = false;
            if (selectedAuthRole === "patient") {
                const age = document.getElementById("auth-age-input").value;
                const gender = document.getElementById("auth-gender-select").value;
                const height = document.getElementById("auth-height-input").value;
                const weight = document.getElementById("auth-weight-input").value;
                const bloodType = document.getElementById("auth-blood-select").value;
                loggedIn = appState.login(email, password, selectedAuthRole, age, gender, height, weight, bloodType);
            } else {
                loggedIn = appState.login(email, password, selectedAuthRole);
            }
            if (loggedIn) {
                authModal.classList.remove("active-modal");
            }
        }
    });

    // Logout trigger
    document.getElementById("nav-logout-btn").addEventListener("click", () => {
        appState.logout();
    });

    // File Drag and Drop events
    const dropzone = document.getElementById("upload-dropzone-el");
    if (dropzone) {
        dropzone.addEventListener("dragover", (e) => e.preventDefault());
        dropzone.addEventListener("drop", handleFileDrop);
        dropzone.addEventListener("click", () => {
            const input = document.createElement("input");
            input.type = "file";
            input.accept = "image/*";
            input.onchange = (e) => {
                if (e.target.files.length > 0) {
                    processUploadedImage(e.target.files[0]);
                }
            };
            input.click();
        });
    }

    // Chatbot actions
    const sendBtn = document.getElementById("chat-send-btn-el");
    const chatInput = document.getElementById("chat-input-el");

    if (sendBtn && chatInput) {
        sendBtn.addEventListener("click", () => sendChatMessage());
        chatInput.addEventListener("keypress", (e) => {
            if (e.key === "Enter") sendChatMessage();
        });
    }
});
