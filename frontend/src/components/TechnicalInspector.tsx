import { describeAlert } from '@/lib/spatialUi';
import { SEVERITY_COLORS } from '@/lib/severity';
import type { InpeAlert } from '@/types/terrapulse';

interface TechnicalInspectorProps {
  alert: InpeAlert;
  onClose: () => void;
}

export default function TechnicalInspector({ alert, onClose }: TechnicalInspectorProps) {
  const detail = describeAlert(alert);

  return (
    <section className="tp-inspector" data-testid="technical-inspector" aria-label="Technical inspector">
      <div className="tp-inspector-top">
        <h3>
          <i style={{ backgroundColor: SEVERITY_COLORS[alert.severity] }} aria-hidden="true" />
          {detail.heading}
        </h3>
        <button type="button" className="tp-btn tp-btn-small" onClick={onClose}>
          Back to overview ×
        </button>
      </div>
      <p className="tp-inspector-class">
        {detail.classLabel} <span className="tp-mono">({detail.classCode})</span>
      </p>
      <dl className="tp-inspector-grid">
        <div>
          <dt>Location</dt>
          <dd>{detail.location}</dd>
        </div>
        <div>
          <dt>Biome</dt>
          <dd>{detail.biome}</dd>
        </div>
        <div>
          <dt>Polygon area</dt>
          <dd className="tp-mono">{detail.area}</dd>
        </div>
        <div>
          <dt>Observed</dt>
          <dd className="tp-mono">{detail.observed}</dd>
        </div>
        <div>
          <dt>Satellite / sensor</dt>
          <dd className="tp-mono">{detail.sensor}</dd>
        </div>
        <div>
          <dt>INPE WFS ID</dt>
          <dd className="tp-mono">{detail.wfsId}</dd>
        </div>
        <div className="tp-inspector-wide">
          <dt>Centroid (lat, lon)</dt>
          <dd className="tp-mono">{detail.centroid}</dd>
        </div>
      </dl>
    </section>
  );
}
