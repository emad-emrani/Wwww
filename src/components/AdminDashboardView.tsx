import React, { useEffect, useRef, useState } from 'react';
import { BusChassisPreset, BusModel } from '../types/busTypes';
import { drawSideLiveryToCanvas } from '../engine/liveryCanvas';
import { Garage3DPreview } from './Garage3DPreview';

interface Props {
  fleet: BusModel[];
  selectedBusIndex: number;
  adMobEnabled: boolean;
  onUpdateFleet: (updatedFleet: BusModel[], newSelectedIndex?: number) => void;
  onToggleAdMob: () => void;
  onLaunch3DTestDrive: (busIndex: number) => void;
  onBackToGameMenu: () => void;
}

export const AdminDashboardView: React.FC<Props> = ({
  fleet,
  selectedBusIndex,
  adMobEnabled,
  onUpdateFleet,
  onToggleAdMob,
  onLaunch3DTestDrive,
  onBackToGameMenu
}) => {
  const [editingIndex, setEditingIndex] = useState<number>(selectedBusIndex);
  const currentBus = fleet[editingIndex] || fleet[0];

  const [exportedJson, setExportedJson] = useState<string>('');
  const [loadedLogo, setLoadedLogo] = useState<HTMLImageElement | null>(null);
  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!currentBus.livery.logoImageURL) {
      setLoadedLogo(null);
      return;
    }
    const img = new Image();
    img.onload = () => setLoadedLogo(img);
    img.src = currentBus.livery.logoImageURL;
  }, [currentBus.livery.logoImageURL]);

  useEffect(() => {
    if (canvas2DRef.current) {
      drawSideLiveryToCanvas(canvas2DRef.current, currentBus.livery, loadedLogo);
    }
  }, [currentBus, loadedLogo]);

  const updateCurrentBus = (patch: Partial<BusModel>) => {
    const next = fleet.map((b, idx) => (idx === editingIndex ? { ...b, ...patch } : b));
    onUpdateFleet(next, editingIndex);
  };

  const updateCurrentLivery = (liveryPatch: Partial<BusModel['livery']>) => {
    const next = fleet.map((b, idx) =>
      idx === editingIndex ? { ...b, livery: { ...b.livery, ...liveryPatch } } : b
    );
    onUpdateFleet(next, editingIndex);
  };

  const handleUploadLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateCurrentLivery({ logoImageURL: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddNewBus = () => {
    const newId = `metro_custom_${Date.now().toString().slice(-4)}`;
    const newBus: BusModel = {
      id: newId,
      name: `حافلة أسطول جديدة ${fleet.length + 1}`,
      routeLabel: `${100 + fleet.length} EXPRESS`,
      preset: 'city',
      maxSpeedKmh: 105,
      handling: 86,
      passengerCapacity: 48,
      priceCoins: 0,
      isUnlockedByDefault: true,
      livery: {
        busLengthMeters: 12.0,
        sidePanelHeightMeters: 1.55,
        baseColorHex: '#9EA6AE',
        brandText: 'METROLINE',
        logoPhysicalWidthMeters: 1.45,
        logoNormalizedPositionX: 0.55,
        logoNormalizedPositionY: 0.48,
        logoImageURL: currentBus.livery.logoImageURL,
        wheelArchPrimaryHex: '#43B047',
        wheelArchSecondaryHex: '#29A9E1'
      }
    };
    const updated = [...fleet, newBus];
    onUpdateFleet(updated, updated.length - 1);
    setEditingIndex(updated.length - 1);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#0b1120', padding: '18px 14px 40px', direction: 'rtl' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto', display: 'grid', gap: 18 }}>
        {/* رأس لوحة التحكم */}
        <div
          style={{
            background: '#1e293b',
            borderRadius: 18,
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            border: '1px solid rgba(56,189,248,0.25)'
          }}
        >
          <div>
            <span
              style={{
                background: 'rgba(67,176,71,0.2)',
                color: '#86efac',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700
              }}
            >
              متزامن مباشرة مع لعبة المتصفح 3D وتطبيق iOS
            </span>
            <h2 style={{ margin: '8px 0 0', color: '#38bdf8', fontSize: 21 }}>
              لوحة التحكم الإدارية لأسطول الحافلات والرسومات
            </h2>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              onClick={handleAddNewBus}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: 'none',
                background: '#22c55e',
                color: '#0f172a',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              + إضافة حافلة جديدة
            </button>
            <button
              onClick={() => onLaunch3DTestDrive(editingIndex)}
              style={{
                padding: '10px 18px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #29a9e1, #2563eb)',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              🎮 قيادة هذه الحافلة الآن 3D
            </button>
            <button
              onClick={onBackToGameMenu}
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                border: '1px solid #475569',
                background: 'transparent',
                color: '#e2e8f0',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              القائمة الرئيسية
            </button>
          </div>
        </div>

        {/* شريط اختيار الحافلة للتعديل */}
        <div style={{ display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
          {fleet.map((b, idx) => (
            <button
              key={b.id}
              onClick={() => setEditingIndex(idx)}
              style={{
                padding: '10px 16px',
                borderRadius: 12,
                border: editingIndex === idx ? '2px solid #38bdf8' : '1px solid #334155',
                background: editingIndex === idx ? 'rgba(56,189,248,0.18)' : '#1e293b',
                color: '#f8fafc',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              🚌 {b.name}
            </button>
          ))}
        </div>

        {/* معاينة حية ثلاثية الأبعاد 360° + معاينة خامة الجانب مقفلة الأبعاد */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 16
          }}
        >
          <div style={cardStyle}>
            <h3 style={{ marginTop: 0, fontSize: 16, color: '#38bdf8' }}>
              معاينة ثلاثية الأبعاد 360° للحافلة الرصاصية
            </h3>
            <Garage3DPreview bus={currentBus} height={235} />
          </div>

          <div style={cardStyle}>
            <h3 style={{ marginTop: 0, fontSize: 16, color: '#4ade80' }}>
              معاينة خامة الهيكل والشعار (قفل الحجم الفيزيائي {currentBus.livery.logoPhysicalWidthMeters} متر)
            </h3>
            <canvas
              ref={canvas2DRef}
              style={{
                width: '100%',
                borderRadius: 12,
                background: '#0f172a',
                border: '1px solid #334155',
                marginTop: 12
              }}
            />
            <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 12, lineHeight: 1.6 }}>
              يتم حساب أبعاد الشعار والأقواس الخضراء والزرقاء بالمتر الحقيقي نسبةً لطول الحافلة (12 متر)، مما يحافظ على نفس حجم الشعار تماماً دون تمدد أو انضغاط بين حافلة المدينة وحافلة السفريات.
            </p>
          </div>
        </div>

        {/* نموذج تعديل الخصائص والرسومات والإعلانات */}
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0, color: '#f8fafc', fontSize: 17 }}>إعدادات الحافلة والرسومات والإعلانات</h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14
            }}
          >
            <div>
              <label style={labelStyle}>فئة الهيكل ثلاثي الأبعاد</label>
              <select
                value={currentBus.preset}
                onChange={(e) => {
                  const preset = e.target.value as BusChassisPreset;
                  updateCurrentBus({ preset });
                  updateCurrentLivery({ sidePanelHeightMeters: preset === 'intercity' ? 1.95 : 1.55 });
                }}
                style={inputStyle}
              >
                <option value="city">حافلة المدينة المنخفضة (رصاصي معدني)</option>
                <option value="intercity">حافلة السفريات المرتفعة (رصاصي فضي)</option>
              </select>
            </div>

            <div>
              <label style={labelStyle}>اسم الحافلة</label>
              <input
                value={currentBus.name}
                onChange={(e) => updateCurrentBus({ name: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>لوحة رقم الخط الإلكترونية (LED)</label>
              <input
                value={currentBus.routeLabel}
                onChange={(e) => updateCurrentBus({ routeLabel: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>السرعة القصوى (كم/س)</label>
              <input
                type="number"
                value={currentBus.maxSpeedKmh}
                onChange={(e) => updateCurrentBus({ maxSpeedKmh: Number(e.target.value) || 90 })}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>درجة اللون الرصاصي المعدني</label>
              <input
                type="color"
                value={currentBus.livery.baseColorHex}
                onChange={(e) => updateCurrentLivery({ baseColorHex: e.target.value })}
                style={{ ...inputStyle, height: 42, padding: 4 }}
              />
            </div>

            <div>
              <label style={labelStyle}>النص الافتراضي للشعار</label>
              <input
                value={currentBus.livery.brandText}
                onChange={(e) => updateCurrentLivery({ brandText: e.target.value })}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>عرض الشعار الموحد بالمتر (ثابت)</label>
              <input
                type="number"
                step="0.05"
                min="0.6"
                max="3.0"
                value={currentBus.livery.logoPhysicalWidthMeters}
                onChange={(e) =>
                  updateCurrentLivery({ logoPhysicalWidthMeters: parseFloat(e.target.value) || 1.45 })
                }
                style={inputStyle}
              />
            </div>

            <div>
              <label style={labelStyle}>رفع شعار / رسمة PNG شفافة</label>
              <input type="file" accept="image/*" onChange={handleUploadLogoFile} style={inputStyle} />
            </div>

            <div>
              <label style={labelStyle}>حالة إعلانات Google AdMob</label>
              <button
                onClick={onToggleAdMob}
                style={{
                  width: '100%',
                  height: 42,
                  borderRadius: 10,
                  border: 'none',
                  fontWeight: 800,
                  cursor: 'pointer',
                  background: adMobEnabled ? '#22c55e' : '#475569',
                  color: '#fff'
                }}
              >
                {adMobEnabled ? 'مفعّلة في اللعبة (AdMob ON)' : 'متوقفة مؤقتاً (AdMob OFF)'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' }}>
            <button
              onClick={() => setExportedJson(JSON.stringify(fleet, null, 2))}
              style={{
                flex: 1,
                minWidth: 220,
                padding: 13,
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #43b047, #29a9e1)',
                color: '#fff',
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              تصدير JSON المتوافق مع تطبيق الآيفون (Xcode / Firebase)
            </button>

            {currentBus.livery.logoImageURL && (
              <button
                onClick={() => updateCurrentLivery({ logoImageURL: '' })}
                style={{
                  padding: '13px 18px',
                  borderRadius: 12,
                  border: '1px solid #ef4444',
                  background: 'transparent',
                  color: '#fca5a5',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                استعادة شعار METROLINE الافتراضي
              </button>
            )}
          </div>

          {exportedJson && (
            <pre
              style={{
                background: '#0f172a',
                padding: 14,
                borderRadius: 12,
                marginTop: 14,
                overflowX: 'auto',
                fontSize: 12,
                direction: 'ltr',
                border: '1px solid #334155'
              }}
            >
              {exportedJson}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};

const cardStyle: React.CSSProperties = {
  background: '#1e293b',
  borderRadius: 18,
  padding: 18,
  border: '1px solid #334155'
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  color: '#cbd5e1',
  marginBottom: 6,
  fontWeight: 600
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #334155',
  background: '#0f172a',
  color: '#f8fafc',
  fontSize: 13
};
