import React, { useState, useEffect } from 'react';
import { 
  X, 
  Check, 
  MapPin, 
  Calendar, 
  Clock, 
  User, 
  Phone, 
  FileText, 
  ArrowRight, 
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  MessageCircle
} from 'lucide-react';
import { clinicData } from '../data/clinicData';
import { generateWhatsAppReservationLink, formatDate } from '../utils/whatsappHelpers';
import { trackBookingClick } from '../utils/clarity';

export default function WhatsAppCTA({ 
  lang = 'ar', 
  isOpen, 
  setIsOpen, 
  preSelectedBranch = null,
  preSelectedService = null,
  onClearPreSelectedService = () => {}
}) {
  const isAr = lang === 'ar';
  const NextArrow = isAr ? ArrowLeft : ArrowRight;
  const PrevArrow = isAr ? ArrowRight : ArrowLeft;

  // Reservation Form State
  const [step, setStep] = useState(1);
  const [branch, setBranch] = useState(clinicData.branches[0].id);
  const [service, setService] = useState(clinicData.services[0].id);
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 5) {
      d.setDate(d.getDate() + 1);
    }
    return d.toISOString().split('T')[0];
  });
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [time, setTime] = useState(clinicData.availableTimes[3] || '03:00 PM');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});

  // Synchronize when a branch is pre-selected
  useEffect(() => {
    if (preSelectedBranch) {
      setBranch(preSelectedBranch);
      setStep(2);
    }
  }, [preSelectedBranch]);

  // Synchronize when a service is pre-selected from a ServiceCard
  useEffect(() => {
    if (preSelectedService) {
      setService(preSelectedService.id);
      setStep(1);
    }
  }, [preSelectedService]);

  // Reset steps when closed
  const handleClose = () => {
    setIsOpen(false);
    setErrors({});
    onClearPreSelectedService();
    // Keep data for user convenience if they re-open
  };

  const selectedBranchObj = clinicData.branches.find(b => b.id === branch) || clinicData.branches[0];
  const selectedServiceObj = clinicData.services.find(s => s.id === service) || clinicData.services[0];

  // Validate required patient fields on step 3
  const validateStep3 = () => {
    const newErrors = {};
    const trimmedName = patientName.trim();
    const trimmedPhone = patientPhone.trim();

    if (!trimmedName) {
      newErrors.patientName = isAr ? 'اسم المريض مطلوب للمتابعة' : 'Patient name is required';
    } else if (trimmedName.length < 2) {
      newErrors.patientName = isAr ? 'يرجى كتابة الاسم بشكل صحيح' : 'Please enter a valid name';
    }

    if (!trimmedPhone) {
      newErrors.patientPhone = isAr ? 'رقم الهاتف مطلوب لتأكيد الحجز' : 'Phone number is required';
    } else if (trimmedPhone.replace(/[\s\-\+\(\)]/g, '').length < 8) {
      newErrors.patientPhone = isAr ? 'يرجى كتابة رقم هاتف صحيح' : 'Please enter a valid phone number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 3) {
      if (!validateStep3()) {
        return;
      }
    }
    setErrors({});
    setStep(step + 1);
  };

  // Final WhatsApp confirmation URL
  const confirmWhatsAppUrl = generateWhatsAppReservationLink({
    branch: isAr ? selectedBranchObj.nameAr : selectedBranchObj.nameEn,
    service: isAr ? selectedServiceObj.titleAr : selectedServiceObj.titleEn,
    date: formatDate(date, lang),
    time: time,
    patientName: patientName,
    phone: patientPhone,
    notes: notes,
    lang: lang
  });

  return (
    <>
      {/* 4-Step Reservation Modal */}
      {isOpen && (
        <div className="modal-backdrop" onClick={handleClose}>
          <div 
            className={`booking-modal-card ${step === 4 ? 'step-4-active' : ''}`} 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="modal-header">
              <div className="modal-header-branding">
                <img 
                  src="/sportivalogo.jpeg" 
                  alt="Sportiva Clinic" 
                  className="modal-logo-badge" 
                />
                <div className="modal-steps-indicator">
                  <span className="step-tag">
                    {isAr 
                      ? `الخطوة ${step} من 4` 
                      : `STEP ${step} OF 4`}
                  </span>
                  <h3 className="modal-step-title">
                    {step === 1 && (isAr ? 'مقر العيادة (الخليفة المأمون)' : 'Clinic Location (Heliopolis)')}
                    {step === 2 && (isAr ? 'اختر نوع الجلسة العلاجية' : 'Choose Service')}
                    {step === 3 && (isAr ? 'حدد التاريخ والموعد المفضل' : 'Pick Date & Time Slot')}
                    {step === 4 && (isAr ? 'جاهز للحجز (تأكيد الواتساب)' : 'Ready to Book')}
                  </h3>
                </div>
              </div>
              <button 
                onClick={handleClose}
                className="modal-close-btn"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Step Progress Dots */}
            <div className="modal-progress-bar">
              {[1, 2, 3, 4].map((s) => (
                <div 
                  key={s} 
                  className={`progress-step-pill ${s === step ? 'active' : ''} ${s < step ? 'completed' : ''}`}
                />
              ))}
            </div>

            {/* Modal Body: Dynamic by Step */}
            <div className="modal-body-content">
              {/* STEP 1: CHOOSE BRANCH (SINGLE CLINIC LOCATION) */}
              {step === 1 && (
                <div className="step-content step-branch">
                  <p className="step-desc">
                    {isAr 
                      ? 'مقر عيادة سبورتيفا المجهز بالكامل بأحدث أجهزة التأهيل والاستشفاء الرياضي:' 
                      : 'Our fully equipped clinic location for sports recovery & physical therapy:'}
                  </p>

                  <div className="branch-selection-grid">
                    {clinicData.branches.map((b) => (
                      <div 
                        key={b.id}
                        onClick={() => setBranch(b.id)}
                        className={`branch-option-card ${branch === b.id ? 'selected' : ''}`}
                      >
                        <div className="branch-radio-indicator">
                          {branch === b.id && <Check size={14} />}
                        </div>
                        <div className="branch-option-info">
                          <div className="branch-title-row">
                            <MapPin size={18} className="branch-pin-icon" />
                            <h4>{isAr ? b.nameAr : b.nameEn}</h4>
                          </div>
                          <p className="branch-addr">{isAr ? b.addressAr : b.addressEn}</p>
                          <span className="branch-landmark">
                            {isAr ? b.landmarkAr : b.landmarkEn}
                          </span>
                          <span className="branch-badge">
                            {isAr ? b.badgeAr : b.badgeEn}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 2: CHOOSE SERVICE & OPTIONAL DOCTOR */}
              {step === 2 && (
                <div className="step-content step-services">
                  <p className="step-desc">
                    {isAr 
                      ? 'حدد الخدمة العلاجية أو التأهيلية التي تحتاجها:' 
                      : 'Select the physiotherapy or recovery service you need:'}
                  </p>

                  <div className="services-selection-grid">
                    {clinicData.services.map((s) => (
                      <div 
                        key={s.id}
                        onClick={() => setService(s.id)}
                        className={`service-option-item ${service === s.id ? 'selected' : ''}`}
                      >
                        <div className="service-radio">
                          {service === s.id && <Check size={14} />}
                        </div>
                        <div className="service-option-text">
                          <h5>{isAr ? s.titleAr : s.titleEn}</h5>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 3: DATE & TIME */}
              {step === 3 && (
                <div className="step-content step-datetime">
                  <div className="form-group">
                    <label className="form-label">
                      <Calendar size={16} />
                      <span>{isAr ? 'تاريخ الجلسة:' : 'Preferred Date:'}</span>
                    </label>
                    <div className="custom-date-picker">
                      <button
                        type="button"
                        onClick={() => setIsCalendarOpen((prev) => !prev)}
                        className="form-input date-picker-trigger"
                      >
                        <span>{formatDate(date, lang)}</span>
                        <Calendar size={16} className="date-trigger-icon" />
                      </button>

                      {isCalendarOpen && (() => {
                        const year = calendarMonth.getFullYear();
                        const month = calendarMonth.getMonth();
                        const firstDay = new Date(year, month, 1).getDay();
                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                        const todayStart = new Date();
                        todayStart.setHours(0, 0, 0, 0);

                        const weekdayLabels = isAr
                          ? ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']
                          : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

                        const monthLabel = calendarMonth.toLocaleDateString(
                          isAr ? 'ar-EG' : 'en-US',
                          { month: 'long', year: 'numeric' }
                        );

                        const cells = [];
                        for (let i = 0; i < firstDay; i++) {
                          cells.push(<div key={`empty-${i}`} className="calendar-day-empty" />);
                        }

                        for (let day = 1; day <= daysInMonth; day++) {
                          const cellDate = new Date(year, month, day);
                          const yyyy = cellDate.getFullYear();
                          const mm = String(cellDate.getMonth() + 1).padStart(2, '0');
                          const dd = String(day).padStart(2, '0');
                          const iso = `${yyyy}-${mm}-${dd}`;
                          const isFriday = cellDate.getDay() === 5;
                          const isPast = cellDate < todayStart;
                          const isDisabled = isFriday || isPast;
                          const isSelected = date === iso;
                          const isToday = cellDate.getTime() === todayStart.getTime();

                          cells.push(
                            <button
                              key={iso}
                              type="button"
                              disabled={isDisabled}
                              title={isFriday ? (isAr ? 'العيادة مغلقة يوم الجمعة' : 'Closed on Fridays') : ''}
                              onClick={() => {
                                setDate(iso);
                                setIsCalendarOpen(false);
                              }}
                              className={`calendar-day-btn ${isDisabled ? 'shaded' : ''} ${isFriday ? 'friday-shaded' : ''} ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}`}
                            >
                              {day}
                            </button>
                          );
                        }

                        return (
                          <div className="date-picker-dropdown">
                            <div className="calendar-header">
                              <button
                                type="button"
                                onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                                className="calendar-nav-btn"
                                aria-label="Previous month"
                              >
                                <ChevronLeft size={16} style={{ transform: isAr ? 'rotate(180deg)' : 'none' }} />
                              </button>
                              <span className="calendar-month-title">{monthLabel}</span>
                              <button
                                type="button"
                                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                                className="calendar-nav-btn"
                                aria-label="Next month"
                              >
                                <ChevronRight size={16} style={{ transform: isAr ? 'rotate(180deg)' : 'none' }} />
                              </button>
                            </div>

                            <div className="calendar-weekdays">
                              {weekdayLabels.map((lbl, idx) => (
                                <span
                                  key={lbl}
                                  className={`calendar-weekday ${idx === 5 ? 'friday-label' : ''}`}
                                >
                                  {lbl}
                                </span>
                              ))}
                            </div>

                            <div className="calendar-days-grid">
                              {cells}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <Clock size={16} />
                      <span>{isAr ? 'اختر الفترة الزمنية المناسبة:' : 'Select Available Time Slot:'}</span>
                    </label>
                    <div className="time-slots-grid">
                      {clinicData.availableTimes.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setTime(t)}
                          className={`time-slot-pill ${time === t ? 'selected' : ''}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Patient Info (Required Name & Phone) */}
                  <div className="patient-inputs-row">
                    <div className="form-group">
                      <label className="form-label">
                        <User size={16} />
                        <span>{isAr ? 'اسم المريض:' : 'Patient Name:'}</span>
                        <span className="required-star">*</span>
                      </label>
                      <input 
                        type="text"
                        placeholder={isAr ? 'مثال: أحمد مصطفى' : 'e.g. Ahmed Mostafa'}
                        value={patientName}
                        onChange={(e) => {
                          setPatientName(e.target.value);
                          if (errors.patientName) {
                            setErrors((prev) => ({ ...prev, patientName: null }));
                          }
                        }}
                        className={`form-input ${errors.patientName ? 'input-error' : ''}`}
                        required
                        aria-required="true"
                      />
                      {errors.patientName && (
                        <span className="field-error-msg">{errors.patientName}</span>
                      )}
                    </div>
                    <div className="form-group">
                      <label className="form-label">
                        <Phone size={16} />
                        <span>{isAr ? 'رقم الهاتف:' : 'Phone Number:'}</span>
                        <span className="required-star">*</span>
                      </label>
                      <input 
                        type="tel"
                        placeholder={isAr ? 'مثال: 010XXXXXXXX' : 'e.g. 010XXXXXXXX'}
                        value={patientPhone}
                        onChange={(e) => {
                          setPatientPhone(e.target.value);
                          if (errors.patientPhone) {
                            setErrors((prev) => ({ ...prev, patientPhone: null }));
                          }
                        }}
                        className={`form-input ${errors.patientPhone ? 'input-error' : ''}`}
                        required
                        aria-required="true"
                      />
                      {errors.patientPhone && (
                        <span className="field-error-msg">{errors.patientPhone}</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: REVIEW & CONFIRM VIA WHATSAPP (NO SWIPE - FULL VIEW) */}
              {step === 4 && (
                <div className="step-content step-confirm no-swipe-review">
                  {/* Compact 2x2 Review Grid */}
                  <div className="review-grid">
                    {/* BRANCH */}
                    <div className="review-cell" title={isAr ? selectedBranchObj.nameAr : selectedBranchObj.nameEn}>
                      <div className="review-cell-icon">
                        <MapPin size={16} />
                      </div>
                      <div className="review-cell-info">
                        <span className="review-cell-label">{isAr ? 'مقر العيادة' : 'LOCATION'}</span>
                        <strong className="review-cell-val">
                          {isAr ? selectedBranchObj.nameAr : selectedBranchObj.nameEn}
                        </strong>
                      </div>
                    </div>

                    {/* SERVICE */}
                    <div className="review-cell" title={isAr ? selectedServiceObj.titleAr : selectedServiceObj.titleEn}>
                      <div className="review-cell-icon">
                        <Sparkles size={16} />
                      </div>
                      <div className="review-cell-info">
                        <span className="review-cell-label">{isAr ? 'الخدمة' : 'SERVICE'}</span>
                        <strong className="review-cell-val">
                          {isAr ? selectedServiceObj.titleAr : selectedServiceObj.titleEn}
                        </strong>
                      </div>
                    </div>

                    {/* DATE */}
                    <div className="review-cell" title={formatDate(date, lang)}>
                      <div className="review-cell-icon">
                        <Calendar size={16} />
                      </div>
                      <div className="review-cell-info">
                        <span className="review-cell-label">{isAr ? 'التاريخ' : 'DATE'}</span>
                        <strong className="review-cell-val">
                          {formatDate(date, lang)}
                        </strong>
                      </div>
                    </div>

                    {/* TIME */}
                    <div className="review-cell" title={time}>
                      <div className="review-cell-icon">
                        <Clock size={16} />
                      </div>
                      <div className="review-cell-info">
                        <span className="review-cell-label">{isAr ? 'الوقت' : 'TIME'}</span>
                        <strong className="review-cell-val">
                          {time}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Patient Info Strip if provided */}
                  {(patientName || patientPhone) && (
                    <div className="review-patient-strip">
                      {patientName && (
                        <span className="patient-chip">
                          <User size={13} />
                          <span>{patientName}</span>
                        </span>
                      )}
                      {patientPhone && (
                        <span className="patient-chip">
                          <Phone size={13} />
                          <span>{patientPhone}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Compact Single-line Notes Input */}
                  <div className="review-notes-wrap">
                    <label className="review-notes-label">
                      <FileText size={14} />
                      <span>{isAr ? 'ملاحظة أو شكوى طبية (اختياري):' : 'Notes / condition description (Optional):'}</span>
                    </label>
                    <input 
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={isAr ? 'مثال: ألم أسفل الظهر مستمر منذ أسبوع...' : 'e.g. Lower back pain for a week...'}
                      className="review-notes-input"
                    />
                  </div>

                  {/* Final WhatsApp Button */}
                  <a
                    href={confirmWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (!patientName.trim() || !patientPhone.trim()) {
                        e.preventDefault();
                        setStep(3);
                        validateStep3();
                        return;
                      }
                      trackBookingClick();
                    }}
                    className="btn-confirm-whatsapp"
                  >
                    <MessageCircle size={20} className="btn-wa-icon" />
                    <span>{isAr ? 'تأكيد الحجز عبر واتساب' : 'Confirm via WhatsApp'}</span>
                  </a>

                  {/* Back / Edit Link */}
                  <button 
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setStep(3);
                    }}
                    className="btn-review-back"
                  >
                    <PrevArrow size={14} />
                    <span>{isAr ? 'تعديل بيانات الحجز' : 'Edit Booking Details'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer Controls (Step 1 to 3 only; Step 4 has its own dedicated actions) */}
            {step < 4 && (
              <div className="modal-footer-controls">
                {step > 1 && (
                  <button 
                    onClick={() => {
                      setErrors({});
                      setStep(step - 1);
                    }}
                    className="btn-modal-prev"
                  >
                    <PrevArrow size={18} />
                    <span>{isAr ? 'السابق' : 'Back'}</span>
                  </button>
                )}

                <button 
                  onClick={handleNext}
                  className="btn-modal-next"
                >
                  <span>{isAr ? 'المتابعة' : 'Next'}</span>
                  <NextArrow size={18} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
