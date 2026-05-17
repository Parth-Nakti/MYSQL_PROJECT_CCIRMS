import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useCreateFIR, useCheckDuplicate } from '../../hooks/useFIR';

const FormSection = ({ title, children }) => (
  <div className="bg-surface-container border border-outline-variant rounded-xl p-lg shadow-2xl space-y-md">
    <h3 className="font-label-caps text-label-caps uppercase text-slate-400 tracking-widest mb-lg">{title}</h3>
    <div className="grid grid-cols-2 gap-lg">
      {children}
    </div>
  </div>
);

const FormInput = ({ label, name, type = "text", placeholder, required = false, readOnly = false, defaultValue }) => (
  <div className="space-y-xs">
    <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">{label}</label>
    <input 
      name={name}
      type={type}
      placeholder={placeholder}
      required={required}
      readOnly={readOnly}
      defaultValue={defaultValue}
      className={`w-full bg-surface-container-high border border-outline-variant rounded p-md text-on-surface focus:border-blue-600 outline-none transition-all ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
    />
  </div>
);

const FIRForm = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const createFIR = useCreateFIR();
  const checkDuplicate = useCheckDuplicate();
  const [duplicateWarning, setDuplicateWarning] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleCheckDuplicate = async () => {
    const form = document.querySelector('#fir-form');
    const formData = new FormData(form);
    const data = {
      complainantName: formData.get('complainantFirst'),
      location: formData.get('crimeLocation'),
      date: formData.get('crimeDate')
    };

    if (!data.complainantName || !data.location || !data.date) {
      alert('Please fill Complainant Name, Location, and Date to check for duplicates.');
      return;
    }

    try {
      const result = await checkDuplicate.mutateAsync(data);
      if (result.duplicate) {
        setDuplicateWarning(result.existingFirId);
      } else {
        alert('No duplicate FIR found. You may proceed.');
        setDuplicateWarning(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const raw = Object.fromEntries(formData.entries());

    // Map form field names → backend field names
    const payload = {
      crimeType: raw.sections || 'General',
      crimeDate: raw.crimeDate,
      crimeLocation: raw.crimeLocation,
      description: raw.description,
      complainantFirst: raw.complainantFirst,
      complainantLast: raw.complainantLast || '',
      complainantPhone: raw.complainantPhone || '',
      complainantAddress: raw.complainantAddress || '',
      complainantGender: raw.complainantGender || 'Unknown',
      accusedFirst: raw.accusedFirst || '',
      accusedLast: raw.accusedLast || '',
      accusedAge: raw.accusedAge || null,
    };

    createFIR.mutate(payload, {
      onSuccess: (data) => {
        setSuccess(data);
      },
    });
  };

  return (
    <div className="p-margin-page space-y-xl animate-fade-in max-w-5xl mx-auto">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-display-lg text-on-surface font-black leading-tight">Register New FIR</h1>
          <p className="text-body-md text-on-surface-variant">First Information Report Entry Portal</p>
        </div>
        <div className="flex gap-md">
          <button type="button" onClick={() => navigate('/police/fir')} className="text-slate-400 px-lg py-sm rounded font-label-caps uppercase tracking-widest text-[12px] hover:bg-slate-800/40 transition-all">DISCARD</button>
          <button form="fir-form" type="submit" disabled={createFIR.isLoading} className="bg-primary-container text-white px-xl py-sm rounded font-bold shadow-lg hover:opacity-90 active:scale-95 disabled:opacity-50 transition-all">
            {createFIR.isLoading ? 'FILING...' : 'FILE FIR'}
          </button>
        </div>
      </header>

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 p-lg rounded-xl flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-md">
            <span className="material-symbols-outlined text-3xl">check_circle</span>
            <div>
              <p className="font-bold">{success.firNumber || `FIR #${success.firId}`} — Registered Successfully</p>
              <p className="text-[11px] text-slate-400">You can now view this FIR in the FIR List.</p>
            </div>
          </div>
          <button onClick={() => navigate('/police/fir')} className="text-[10px] font-black uppercase tracking-widest bg-emerald-500 text-[#003922] px-md py-2 rounded">VIEW LIST</button>
        </div>
      )}

      {duplicateWarning && (
        <div className="bg-amber-500/10 border border-amber-500/30 text-amber-500 p-lg rounded-xl flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-md">
            <span className="material-symbols-outlined text-3xl">warning</span>
            <div>
              <p className="font-bold uppercase tracking-tighter">Potential Duplicate Detected</p>
              <p className="text-body-sm opacity-80">An FIR with similar details already exists: <span className="font-mono-data font-bold">#{duplicateWarning}</span></p>
            </div>
          </div>
          <button onClick={() => navigate(`/police/fir/${duplicateWarning}`)} className="text-[10px] font-black uppercase tracking-widest bg-amber-500 text-[#210507] px-md py-2 rounded">View Existing</button>
        </div>
      )}

      <form id="fir-form" onSubmit={handleSubmit} className="space-y-xl">
        <FormSection title="1. Complainant Details">
          <FormInput label="First Name" name="complainantFirst" placeholder="First name" required />
          <FormInput label="Last Name" name="complainantLast" placeholder="Last name" />
          <FormInput label="Gender" name="complainantGender" placeholder="Male / Female / Other" />
          <FormInput label="Phone Number" name="complainantPhone" placeholder="+91 00000 00000" required />
          <div className="col-span-2">
            <FormInput label="Permanent Address" name="complainantAddress" placeholder="Full residential address..." />
          </div>
        </FormSection>

        <FormSection title="2. Incident Details">
          <div className="col-span-2 flex justify-end">
            <button 
              type="button" 
              onClick={handleCheckDuplicate}
              className="text-blue-500 font-label-caps text-[10px] uppercase tracking-widest border border-blue-500/30 px-md py-2 rounded hover:bg-blue-500/10 transition-all"
            >
              Check for duplicate FIR
            </button>
          </div>
          <FormInput label="Date of Incident" name="crimeDate" type="date" required />
          <FormInput label="Time of Incident" name="crimeTime" type="time" />
          <div className="col-span-2">
            <FormInput label="Incident Location" name="crimeLocation" placeholder="Specific landmark, street, district..." required />
          </div>
          <div className="col-span-2 space-y-xs">
            <label className="font-label-caps text-[10px] uppercase text-slate-400 tracking-widest">Incident Description</label>
            <textarea 
              name="description"
              required
              rows="4"
              placeholder="Provide a detailed account of the incident..."
              className="w-full bg-surface-container-high border border-outline-variant rounded p-md text-on-surface focus:border-blue-600 outline-none transition-all resize-none"
            ></textarea>
          </div>
          <div className="col-span-2">
            <FormInput label="IPC Sections / Crime Type" name="sections" placeholder="e.g. Theft, Assault, IPC 379" required />
          </div>
        </FormSection>

        <FormSection title="3. Accused Details (if known)">
          <FormInput label="First Name" name="accusedFirst" placeholder="Leave blank if unknown" />
          <FormInput label="Last Name" name="accusedLast" placeholder="Leave blank if unknown" />
          <FormInput label="Approx. Age" name="accusedAge" type="number" />
        </FormSection>

        <FormSection title="4. Investigating Officer">
          <FormInput label="Officer Name" name="officerName" defaultValue={user?.name} readOnly />
          <FormInput label="Badge / ID" name="officerId" defaultValue={user?.id} readOnly />
        </FormSection>
      </form>
    </div>
  );
};

export default FIRForm;
