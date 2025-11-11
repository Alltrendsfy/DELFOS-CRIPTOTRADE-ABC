
/**
 * Asset Selection Page
 * Página do dashboard para visualização e gestão da seleção de ativos
 */

import { Metadata } from 'next';
import AssetSelectionDashboard from '@/components/selection/asset-selection-dashboard';

export const metadata: Metadata = {
  title: 'Seleção de Ativos | DELFOS',
  description: 'Motor quantitativo de seleção dos melhores ativos para day trading',
};

export default function AssetSelectionPage() {
  return (
    <div className="container mx-auto py-6 space-y-8">
      <AssetSelectionDashboard />
    </div>
  );
}
