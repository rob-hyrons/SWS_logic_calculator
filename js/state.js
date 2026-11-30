let lathData = [], axleData = [], motorData = [], bottomLathData = [], safetyBrakeData = [], endplateData = [], wicketData = [], endlockData = [], guideData = [], chainDriveData = [], bearingData = [];
let userSelectedAxleIndex = null;
let userSelectedEndplateIndex = null;
let lathImageMap = new Map();
let safetyBrakeImageMap = new Map();
let motorImageMap = new Map();
let guideImageMap = new Map();
let bottomLathImageMap = new Map();
let currentFilteredMotors = [], currentFilteredEndplates = [];
let calculatedRotations = 0, maxCoilDiameter = 0;
let lastTorqueProfile = [];
let visionCalcs = null;

const dom = {};
[
    'width', 'widthType', 'guideType', 'additionalLength', 'height', 'lathType', 'bottomLathType', 'friction', 'import-status',
    'total-axle-length', 'weight-kg', 'axle-deflection', 'deflection-ratio', 'ratio-paragraph',
    'recommendation-box', 'deflection-graphic-container', 'torque-graph-container', 'lath-count', 'laths-to-lift',
    'max-torque', 'total-revolutions', 'motorMountingType', 'motorVoltageFilter', 'motorManufacturerFilter', 'motorUsageFilter', 'motorManualOverrideFilter', 'motorSelector', 'motor-name', 'motor-torque', 'motor-rpm',
    'motor-driveshaft-dia', 'motor-cycles-per-hour', 'axleType', 'opening-time', 'motor-torque-line', 'axle-weight', 'axle-material-grade', 'moment-of-inertia', 'total-deflection-weight',
    'safety-brake-torque', 'safety-brake-name', 'safety-brake-motor-torque',
    'safetyBrakeSelector', 'shutter-graphic-container', 'safety-brake-driveshaft',
    'curtain-height-extended', 'curtain-height-compressed', 'endplateSelector', 'matSteel', 'matAluminium', 'endplate-name', 'endplate-size',
    'endplate-material', 'max-coil-diameter', 'prev-endplate-name', 'prev-endplate-height', 'next-endplate-name', 'next-endplate-height',
    'width-warning', 'curtain-area', 'lifted-curtain-area', 'printButton', 'dxfButton', 'wicketDoorSelector', 'wicket-door-name', 'wicket-door-height', 'wicket-door-width',
    'wicket-graphic-container', 'laths-at-wicket', 'wicket-lath-height', 'wicket-max-torque', 'wicket-torque-graph-container',
    'addVision', 'vision-slat-options', 'visionLathType', 'visionStartHeight', 'visionPanelHeight', 'axle-safety-factor', 'power-consumed',
    'powderCoated', 'axle-cross-section-container', 'visionLathImageDisplay', 'safety-brake-capacity',
    'safety-brake-image-container', 'safetyBrakeImageDisplay', 'endplate-graphic-container', 'endplate-downward-force',
    'endplate-pullout-force', 'endplate-force-diagram-container', 'includeDeflectionInSizing', 'effective-coil-para', 'effective-coil-diameter', 'useCollar', 'collarSize',
    'vision-percentage', 'vision-percentage-para', 'vision-area-m2', 'vision-area-m2-para', 'endlockType', 'endlock-weight',
    'admin-content', 'tab-content', 'importCsvButton', 'shapeCircular', 'shapeOctagonal', 'collar-size-group', 'torque-weight-kg',
    'useCustomLath', 'custom-lath-options', 'customLathWeight', 'customTorqueWeight', 'max-torque-inputs', 'motor-name-inputs', 'motor-torque-inputs', 'motor-torque-line-inputs',
    'width-graphic-container', 'calculated-curtain-width', 'calculated-clear-opening', 'calculated-overall-width', 'axleFixity',
    'reportLathType', 'reportLathLimit', 'reportLathType2', 'chainSizeDisplay', 'motorTeeth', 'barrelTeeth', 'chainPitch',
    'chain-ratio', 'chain-torque-barrel', 'chain-torque-motor', 'chain-tension', 'chain-breaking-load', 'chain-safety-factor', 'chain-graphic-container',
    'sprocketDiameter', 'plateWheelDiameter', 'chain-tension-n', 'chain-breaking-load-n', 'total-applied-friction',
    'motor-image-container', 'motorImageDisplay', 'motor-limit-turns', 'motor-limit-warning',
    'bearing-name', 'bearing-capacity', 'bearing-warning',
    'safety-brake-max-speed', 'actual-barrel-speed', 'safety-brake-speed-warning', 'weld-shaft-dia', 'weld-plate-thickness', 'weld-applied-torque', 'weld-capacity-torque', 'weld-perimeter', 'weld-max-force', 'weld-status', 'weld-graphic-container',
    'isSlopingBottomLath', 'slope-tab-btn', 'slope-content', 'slopeLeftHeight', 'slopeRightHeight', 'slopeFoldLength', 'slopeThickness',
    'slope-front-view', 'slope-section-view', 'slope-unfolded-view', 'slopeMaterial', 'slope-weight',
    'reverseCoil', 'reportReverseCoil', 'heightType'
].forEach(id => {
    const el = document.getElementById(id);
    if (el) dom[id] = el;
});

function getActiveCollarSize() {
    if (dom.useCollar && dom.useCollar.checked) {
        return parseFloat(dom.collarSize.value) || 0;
    }
    return 0;
}

const tabButtons = document.querySelectorAll('.tab-button');
tabButtons.forEach(button => {
    button.addEventListener('click', () => switchTab(button.dataset.tab));
});

function switchTab(targetTabId) {
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    tabButtons.forEach(b => b.classList.remove('active'));
    document.getElementById(targetTabId).classList.add('active');
    document.querySelector(`.tab-button[data-tab="${targetTabId}"]`).classList.add('active');
    if (targetTabId === 'axle-content') {
        const length = parseFloat(dom['total-axle-length'].textContent) || 0;
        const deflection = parseFloat(dom['axle-deflection'].textContent) || 0;
        drawDeflectionGraphic(length, deflection);
        const selectedAxleIndex = dom.axleType.value;
        if (selectedAxleIndex !== "" && axleData[selectedAxleIndex]) {
            const collarSize = getActiveCollarSize();
            drawAxleCrossSection(axleData[selectedAxleIndex], collarSize);
        } else { drawAxleCrossSection(null); }
    } else if (targetTabId === 'motor-content') {
        drawTorqueGraph(lastTorqueProfile, dom['torque-graph-container']);
    } else if (targetTabId === 'wicket-content') {
        const curtainWidth = parseFloat(dom['calculated-curtain-width'].textContent) || 0;
        updateWicketCalculationsAndGraphic({ cast: 0, wind: 0 }, curtainWidth);
    } else if (targetTabId === 'endplate-content') {
        const selectedIndex = parseInt(dom.endplateSelector.value, 10);
        const selectedLath = lathData.length > 0 ? lathData[dom.lathType.value] : null;
        const selectedAxle = axleData.length > 0 ? axleData[dom.axleType.value] : null;
        const numLaths = parseInt(dom['lath-count'].textContent) || 0;
        if (!isNaN(selectedIndex) && currentFilteredEndplates[selectedIndex]) {
            const plate = currentFilteredEndplates[selectedIndex];
            drawEndplateGraphic(plate, maxCoilDiameter, selectedAxle, selectedLath, numLaths);
            calculateEndplateForces(plate);
        } else {
            drawEndplateGraphic(null, 0, null, null, 0);
            calculateEndplateForces(null);
        }
    } else if (targetTabId === 'chain-content') {
        updateChainCalculations();
    } else if (targetTabId === 'safety-brake-content') {
        calculateSafetyBrakeSelection();
    } else if (targetTabId === 'slope-content') {
        drawSlopingLathGraphics();
    }
}

let currentZoom = 100;
function adjustZoom(amount) {
    currentZoom += amount;
    if (currentZoom < 30) currentZoom = 30;
    if (currentZoom > 200) currentZoom = 200;

    const shutterContainer = document.getElementById('shutter-graphic-container');
    const widthContainer = document.getElementById('width-graphic-container');
    const zoomText = document.getElementById('zoom-level-text');

    if (shutterContainer) shutterContainer.style.width = currentZoom + "%";
    if (widthContainer) widthContainer.style.width = currentZoom + "%";
    if (zoomText) zoomText.innerText = currentZoom + "%";
}

[
    'width', 'widthType', 'guideType', 'additionalLength', 'height', 'heightType', 'friction',
    'motorMountingType', 'motorVoltageFilter', 'motorManufacturerFilter',
    'motorUsageFilter', 'motorManualOverrideFilter', 'bottomLathType', 'lathType',
    'matSteel', 'matAluminium', 'visionLathType', 'visionStartHeight',
    'visionPanelHeight', 'powderCoated', 'includeDeflectionInSizing', 'useCollar', 'collarSize',
    'endlockType', 'useCustomLath', 'customLathWeight', 'customTorqueWeight',
    'axleFixity', 'chainPitch', 'slopeLeftHeight', 'slopeRightHeight',
    'slopeFoldLength', 'slopeThickness', 'slopeMaterial', 'shapeCircular', 'shapeOctagonal',
    'reverseCoil'
].forEach(id => {
    if (dom[id]) {
        dom[id].addEventListener('input', () => {
            if (['width', 'height', 'widthType', 'lathType', 'bottomLathType', 'shapeCircular', 'shapeOctagonal', 'powderCoated', 'useCustomLath', 'customLathWeight'].includes(id)) {
                userSelectedAxleIndex = null;
                userSelectedEndplateIndex = null;
            }

            if (id === 'useCustomLath') {
                dom['custom-lath-options'].style.display = dom.useCustomLath.checked ? 'block' : 'none';
                dom.lathType.disabled = dom.useCustomLath.checked;
            }

            if (id === 'useCollar') {
                dom['collar-size-group'].style.display = dom.useCollar.checked ? 'block' : 'none';
            }

            if (id === 'lathType' && lathData.length > 0) {
                const selectedLath = lathData[dom.lathType.value];
                if (selectedLath && selectedLath['Friction %'] !== undefined) {
                    dom.friction.value = selectedLath['Friction %'];
                }
                if (typeof filterMotorUsageByLath === 'function') {
                    filterMotorUsageByLath(dom.lathType.value);
                }
            }
            updateAllCalculations();
        });
    }
});

if (dom.axleType) {
    dom.axleType.addEventListener('change', (e) => {
        if (e.target.value !== "") {
            userSelectedAxleIndex = parseInt(e.target.value, 10);
            updateAllCalculations();
        }
    });
}

if (dom.endplateSelector) {
    dom.endplateSelector.addEventListener('change', (e) => {
        if (e.target.value !== "" && e.target.value !== null) {
            userSelectedEndplateIndex = parseInt(e.target.value, 10);
            updateAllCalculations();
        }
    });
}

if (dom.motorSelector) {
    dom.motorSelector.addEventListener('change', () => {
        if (typeof updateSelectedMotorInfo === 'function') updateSelectedMotorInfo();
        updateWeldCalculations();
    });
}

if (dom.safetyBrakeSelector) {
    dom.safetyBrakeSelector.addEventListener('change', () => {
        if (typeof updateSelectedSafetyBrakeInfo === 'function') updateSelectedSafetyBrakeInfo();
        updateWeldCalculations();
    });
}

if (dom.wicketDoorSelector) {
    dom.wicketDoorSelector.addEventListener('change', () => {
        if (typeof updateSelectedWicketInfo === 'function') updateSelectedWicketInfo();
    });
}

if (dom.isSlopingBottomLath) {
    dom.isSlopingBottomLath.addEventListener('change', () => {
        const showSlope = dom.isSlopingBottomLath.checked;
        if (dom['slope-tab-btn']) {
            dom['slope-tab-btn'].style.display = showSlope ? 'block' : 'none';
        }
        if (!showSlope && document.getElementById('slope-content').classList.contains('active')) {
            switchTab('inputs-content');
        }
        updateAllCalculations();
    });
}

if (dom.addVision) {
    dom.addVision.addEventListener('change', () => {
        dom['vision-slat-options'].style.display = dom.addVision.checked ? 'block' : 'none';
        updateAllCalculations();
    });
}

if (dom.printButton) {
    dom.printButton.addEventListener('click', () => {
        syncSummaryForPrint();
        const wicketActive = dom.wicketDoorSelector.value !== "";
        const slopeActive = dom.isSlopingBottomLath.checked;
        document.body.classList.toggle('hide-wicket-print', !wicketActive);
        document.body.classList.toggle('hide-slope-print', !slopeActive);
        window.print();
    });
}

if (dom.dxfButton) {
    dom.dxfButton.addEventListener('click', () => {
        downloadDXF();
    });
}

if (document.getElementById('bimButton')) {
    document.getElementById('bimButton').addEventListener('click', () => {
        downloadIFC();
    });
}

if (dom.importCsvButton) {
    dom.importCsvButton.addEventListener('click', () => {
        handleCsvImport();
    });
}

function updatePrintStyles() {
    document.querySelectorAll('.tab-pane').forEach(pane => {
        const tabButton = document.querySelector(`.tab-button[data-tab="${pane.id}"]`);
        if (tabButton && tabButton.style.display === 'none') {
            pane.classList.add('hide-in-print');
        } else {
            pane.classList.remove('hide-in-print');
        }
    });
}

function handleShapeChange() {
    const collarGroup = dom['collar-size-group'];
    collarGroup.style.display = (dom.useCollar && dom.useCollar.checked) ? 'block' : 'none';
    userSelectedAxleIndex = null;
    updateAllCalculations();
}

function checkPassword() {
    const passwordInput = document.getElementById('page-password').value;
    const errorMsg = document.getElementById('password-error');

    if (passwordInput === "SWS321!$") {
        document.getElementById('password-overlay').style.display = 'none';
    } else {
        errorMsg.style.display = 'block';
    }
}

document.getElementById('page-password').addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        checkPassword();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    updateAllCalculations();
});

window.addEventListener('load', () => {
    const excelFileUrl = 'https://raw.githubusercontent.com/rob-hyrons/SWS_logic_calculator/main/Calculation%20Data.xlsx';
    const statusDiv = document.getElementById('import-status');
    statusDiv.textContent = 'Loading data from repository...';
    statusDiv.style.color = '#555';

    fetch(excelFileUrl)
        .then(response => {
            if (!response.ok) { throw new Error(`Network response was not ok: ${response.statusText}`); }
            return response.arrayBuffer();
        })
        .then(fileData => { processExcelFile(fileData); })
        .catch(error => {
            statusDiv.textContent = 'Failed to fetch the Excel file from the repository. Please check the console for details.';
            statusDiv.style.color = 'red';
            console.error('There has been a problem with the fetch operation:', error);
        });

    if (document.getElementById('exportJsonButton')) {
        document.getElementById('exportJsonButton').addEventListener('click', exportConfigurationJson);
        
    }
});
