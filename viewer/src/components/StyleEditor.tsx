import React from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Popover } from '@astryxdesign/core/Popover';
import type { NodeColor, NodeIcon, NodeIconRef, NodeKind, NodeShapeName } from '@core/types';
import { NODE_COLORS, NODE_ICONS, NODE_SHAPES } from '@core/types';
import { colorForKind, iconForKind, shapeForKind } from '@core/theme';
import { DIAGRAM_ICON_LABELS, iconPaths } from '@core/diagram-icons';
import { shapeGeometry } from '@core/shape-geometry';
import { accentFill, accentStroke } from '../canvas/palette';
import { classNames } from '../util';

export interface StyleValue {
  shape?: NodeShapeName | null;
  color?: NodeColor | null;
  icon?: NodeIconRef | null;
}

const SHAPE_LABELS: Record<NodeShapeName, string> = {
  rounded: 'Rounded box',
  rect: 'Rectangle',
  pill: 'Pill',
  cylinder: 'Cylinder',
  hexagon: 'Hexagon',
  diamond: 'Diamond',
  ellipse: 'Ellipse',
  parallelogram: 'Parallelogram',
  note: 'Note',
};

function DiagramGlyph({ name, size = 16 }: { name: NodeIcon; size?: number }): React.ReactElement {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {iconPaths(name).map((d, index) => (
        <path key={index} d={d} />
      ))}
    </svg>
  );
}

function ShapePreview({ shape }: { shape: NodeShapeName }): React.ReactElement {
  const geometry = shapeGeometry(shape, { x: 4, y: 5, w: 36, h: 20 });
  if (geometry.type === 'ellipse') {
    return <ellipse cx={geometry.cx} cy={geometry.cy} rx={geometry.rx} ry={geometry.ry} />;
  }
  if (geometry.type === 'rect') {
    return <rect x={geometry.x} y={geometry.y} width={geometry.w} height={geometry.h} rx={geometry.rx || undefined} />;
  }
  return <path d={geometry.d} />;
}

export function StyleEditor({
  kind,
  value,
  onChange,
  onReset,
}: {
  kind: NodeKind;
  value: StyleValue;
  onChange: (patch: StyleValue) => void;
  onReset?: () => void;
}): React.ReactElement {
  const defaultShape = shapeForKind(kind);
  const defaultColor = colorForKind(kind);
  const defaultIcon = iconForKind(kind);
  const shape = value.shape ?? defaultShape;
  const color = value.color ?? defaultColor;
  const icon = value.icon === 'none' ? null : (value.icon ?? defaultIcon);
  const iconLabel = icon ? DIAGRAM_ICON_LABELS[icon] : 'None';

  return (
    <div className="style-editor">
      <div className="style-row">
        <span className="style-row-label">Shape</span>
        <div className="style-shapes" role="group" aria-label="Node shape">
          {NODE_SHAPES.map((option) => {
            const active = value.shape === option;
            return (
              <button
                key={option}
                type="button"
                className={classNames('style-shape', active && 'is-active')}
                aria-label={`${SHAPE_LABELS[option]}${option === defaultShape ? ' (default)' : ''}`}
                aria-pressed={active}
                title={`${SHAPE_LABELS[option]}${option === defaultShape ? ' (default)' : ''}`}
                onClick={() => onChange({ shape: option })}
              >
                <svg viewBox="0 0 44 30" width="36" height="24" fill="none" stroke="currentColor" strokeWidth="1.4">
                  <ShapePreview shape={option} />
                </svg>
              </button>
            );
          })}
        </div>
      </div>

      <div className="style-row">
        <span className="style-row-label">Colour</span>
        <div className="style-swatches" role="group" aria-label="Node colour">
          <button
            type="button"
            className={classNames('style-auto', value.color == null && 'is-active')}
            aria-pressed={value.color == null}
            title={`Auto: ${defaultColor}`}
            onClick={() => onChange({ color: null })}
          >
            Auto
          </button>
          {NODE_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              className={classNames('style-swatch', value.color === option && 'is-active')}
              style={{ background: accentFill(option), borderColor: accentStroke(option) }}
              aria-label={option}
              aria-pressed={value.color === option}
              title={option}
              onClick={() => onChange({ color: option })}
            >
              <span style={{ background: accentStroke(option) }} />
            </button>
          ))}
        </div>
      </div>

      <div className="style-row">
        <span className="style-row-label">Icon</span>
        <div className="style-icon-row">
          <Popover
            label="Choose an icon"
            placement="below"
            alignment="start"
            content={
              <div className="style-icons" role="group" aria-label="Node icon">
                <button
                  type="button"
                  className={classNames('style-icon-wide', value.icon == null && 'is-active')}
                  aria-pressed={value.icon == null}
                  onClick={() => onChange({ icon: null })}
                >
                  Auto
                </button>
                <button
                  type="button"
                  className={classNames('style-icon-wide', value.icon === 'none' && 'is-active')}
                  aria-pressed={value.icon === 'none'}
                  onClick={() => onChange({ icon: 'none' })}
                >
                  None
                </button>
                {NODE_ICONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={classNames(value.icon === option && 'is-active')}
                    aria-label={DIAGRAM_ICON_LABELS[option]}
                    aria-pressed={value.icon === option}
                    title={DIAGRAM_ICON_LABELS[option]}
                    onClick={() => onChange({ icon: option })}
                  >
                    <DiagramGlyph name={option} />
                  </button>
                ))}
              </div>
            }
          >
            <button type="button" className="style-icon-trigger" aria-label={`Icon: ${iconLabel}`}>
              {icon ? <DiagramGlyph name={icon} size={14} /> : <span className="style-icon-none">–</span>}
              <span>{iconLabel}</span>
            </button>
          </Popover>
          <span className="style-resolved">
            {value.shape || value.color || value.icon ? 'Custom' : `Auto from ${kind}`}
          </span>
        </div>
      </div>

      {onReset ? (
        <div className="style-appearance-foot">
          <Button label="Reset to kind defaults" variant="ghost" size="sm" onClick={onReset} />
        </div>
      ) : null}
    </div>
  );
}
