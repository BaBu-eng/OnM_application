const $ = (id) => document.getElementById(id);
const val = (id) => $(id).value;
const form = $("inspectionForm");
const log = (msg) => {
  $("logMessage").textContent = msg;
};

// Show/hide a block and disable its inputs while hidden,
// so hidden "required" fields never block submission.
function show(el, visible) {
  el.hidden = !visible;
  el.querySelectorAll("input,select").forEach((i) => {
    i.disabled = !visible;
  });
}

// The actual meter number must differ from the registered MSN.
// The MSN is read from the "Complaint Information" card.
const normalizeMsn = (text) => text.replace(/\s+/g, "").toUpperCase();
const registeredMsn = () => {
  const label = [...document.querySelectorAll(".detail-grid .label")].find(
    (el) => el.textContent.trim() === "MSN",
  );
  return label ? label.nextElementSibling.textContent : "";
};

function validateActualMeterNumber() {
  const input = $("actualMeterNumber");
  const entered = normalizeMsn(input.value);
  const same = entered !== "" && entered === normalizeMsn(registeredMsn());
  const message = same
    ? "Actual meter number must not be the same as MSN " +
      registeredMsn().trim()
    : "";
  input.setCustomValidity(message); // a non-empty message blocks Submit
  return message;
}

$("actualMeterNumber").addEventListener("input", validateActualMeterNumber);
$("actualMeterNumber").addEventListener("change", () => {
  const message = validateActualMeterNumber();
  if (message) {
    log(message);
    $("actualMeterNumber").reportValidity();
  }
});

// "MR Required" is removed (not just hidden) for faulty meters,
// because some mobile browsers still list hidden <option>s.
const mrOption = [...$("complaintStatus").options].find(
  (o) => o.text.trim() === "MR Required",
);
const mrNextOption = mrOption.nextElementSibling;

function toggleMrRequired(visible) {
  const select = $("complaintStatus");
  if (visible && !mrOption.parentNode) {
    select.insertBefore(mrOption, mrNextOption);
  } else if (!visible && mrOption.parentNode) {
    if (mrOption.selected) select.value = ""; // user must choose again
    mrOption.remove();
  }
}

function update() {
  const hold = val("proceedJob") === "Address",
    rem = !hold;
  const access = val("meterAccessibleSelect") === "Yes";
  const availNo = val("meterAvailableSelect") === "No";
  const general = rem && access && !availNo; // category, hardware, meter issue
  const post = rem && access && !availNo; // meter serial, kWh, photo, etc.
  const power = val("meterPowerSelect") === "Yes";
  const hwYes = val("hardwareRequiredSelect") === "Yes";
  const powerOn = post && power;
  // Any selected Meter Condition other than OK (value "Healthy") is faulty
  const faulty = !["", "Healthy"].includes(val("meterStatus"));
  const showError = powerOn && !faulty; // Meter Error + change checklist
  toggleMrRequired(!(post && faulty));

  // Parents first, then children (a parent re-enables its descendants)
  show($("addressReasonGroup"), hold);
  show($("remainingJobFields"), rem);
  show($("generalFields"), general);
  show($("meterAccessibleReasonGroup"), rem && !access);
  show($("meterAvailableGroup"), rem && access);
  show($("meterAvailableReasonGroup"), rem && access && availNo);
  show($("postMeterAvailableFields"), post);
  // Hardware Required (and Hardware Type): only when the meter powered up
  show($("hardwareSection"), general && power);
  show($("hardwareReasonGroup"), general && power && hwYes);
  show($("meterMismatchGroup"), post && val("meterMismatchSelect") === "Yes");
  show($("meterPowerReasonGroup"), post && !power);

  // Meter Error: only when the meter powered up and is not faulty
  show($("meterErrorSelect").closest(".form-group"), showError);
  show($("meterErrorGroup"), showError && val("meterErrorSelect") === "Yes");

  // Change checklist: also needs a matching meter number
  const showChecklist = showError && val("meterMismatchSelect") === "No";
  show($("changeChecklist"), showChecklist);
  if (!showChecklist) {
    $("changeChecklist")
      .querySelectorAll("input")
      .forEach((box) => (box.checked = false));
  }

  // kWh / photo / OCR needed only if the meter powered up
  // Faulty conditions make Meter OCR and kWh optional
  const readingReq = power && !faulty;
  $("meterKwh").required = readingReq;
  $("meterPhoto").required = power;
  $("meterOcrRequiredMark").hidden = $("meterKwhRequiredMark").hidden =
    !readingReq;
  $("meterPhotoRequiredMark").hidden = !power;
  // Meter Error is optional: it is only visible when the meter powered up
  $("meterErrorRequiredMark").hidden = true;
  $("meterErrorSelect").required = false;
  $("meterErrorCode").required = true;
}

form.addEventListener("change", (e) => {
  if (e.target.type === "file") {
    e.target.closest(".upload-box").querySelector(".file-name").textContent = e
      .target.files[0]
      ? e.target.files[0].name
      : "No file chosen";
  }
  update();
});

// Camera / upload buttons
form.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  if (btn.dataset.action) {
    const input = btn.closest(".upload-box").querySelector("input[type=file]");
    if (btn.dataset.action === "camera")
      input.setAttribute("capture", "environment");
    else input.removeAttribute("capture");
    input.click();
  } else if (btn.title === "Scan") {
    log("QR / barcode scanner needs camera access (not wired up yet).");
  } else if (btn.id === "meterOcrBtn") {
    log("Meter OCR is not wired up yet.");
  }
});

$("performRead").addEventListener("click", () => {
  log("Reading meter...");
  setTimeout(
    () => log("Read complete (demo). Connect a real meter/API here."),
    1500,
  );
});

$("directionBtn").addEventListener("click", () => {
  window.open(
    "https://www.google.com/maps/dir/?api=1&destination=19.7069207,77.171852",
    "_blank",
  );
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = {};
  form.querySelectorAll("input,select").forEach((el) => {
    if (el.disabled || !el.id) return;
    data[el.id] =
      el.type === "checkbox"
        ? el.checked
        : el.type === "file"
          ? el.files[0]
            ? el.files[0].name
            : ""
          : el.value;
  });
  console.log("Inspection data:", data);
  log(
    "Submitted at " +
      new Date().toLocaleTimeString() +
      " (" +
      Object.keys(data).length +
      " fields)",
  );
  window.scrollTo({
    top: document.body.scrollHeight,
    behavior: "smooth",
  });
});

update();
