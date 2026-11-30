import type { ComponentType } from 'react';
import { IconInfoCircle } from '@tabler/icons-react';
import { Card, CardContent } from './ui/Card';
import { Button } from './ui/Button';
import { Badge, type BadgeProps } from './ui/Badge';
import { cn } from '../lib/utils';

/**
 * Generic status-aware feature card — same visual design as `ModuleCard`
 * (icon chip, name, status badge, description, optional note, status-driven
 * CTA), for features whose status/CTA come from their own existing service
 * rather than the Account Add-ons activation model (businessModulesService).
 * Used on the More Features page for Same Day Delivery, API Integration, and
 * Shopify, which all link straight to their existing dedicated pages/flows.
 */
export function FeatureCard({
  icon: Icon, name, description, statusLabel, statusVariant,
  note, ctaLabel, ctaDisabled, ctaVariant = 'outline', onCtaClick, dimmed,
}: {
  icon: ComponentType<{ className?: string }>;
  name: string;
  description: string;
  statusLabel: string;
  statusVariant: BadgeProps['variant'];
  note?: string;
  /** Omit entirely to render no CTA (e.g. an already-enabled feature needing no action). */
  ctaLabel?: string;
  ctaDisabled?: boolean;
  ctaVariant?: 'default' | 'outline';
  onCtaClick?: () => void;
  dimmed?: boolean;
}) {
  return (
    <Card className={cn('flex flex-col', dimmed && 'opacity-75')}>
      <CardContent className="p-5 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
              <Icon className="w-[18px] h-[18px] text-gray-500" />
            </div>
            <h3 className="text-sm font-semibold text-gray-900 leading-snug">{name}</h3>
          </div>
          <Badge variant={statusVariant} className="flex-shrink-0">{statusLabel}</Badge>
        </div>

        <p className="text-sm text-gray-600 mt-2 leading-relaxed">{description}</p>

        {note && (
          <div className="mt-3 flex items-start gap-1.5">
            <IconInfoCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-gray-500" />
            <span className="text-xs leading-snug text-gray-500">{note}</span>
          </div>
        )}

        {ctaLabel && (
          <div className="mt-4 pt-3 border-t border-gray-100">
            <Button size="sm" variant={ctaVariant} disabled={ctaDisabled} onClick={onCtaClick} className="w-full">
              {ctaLabel}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
