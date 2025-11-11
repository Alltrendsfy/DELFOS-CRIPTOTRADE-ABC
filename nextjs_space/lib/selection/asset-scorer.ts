
/**
 * DELFOS - Asset Scorer
 * Sistema de scoring multi-fator para ranking de ativos
 */

export interface AssetMetrics {
  symbol: string;
  pairSymbol: string;
  volumeUsd: number;
  volatility7d: number | null;
  volatility30d: number | null;
  momentum24h: number | null;
  momentum7d: number | null;
  trendStrength: number | null;
  atrDaily: number | null;
  spreadMid: number | null;
  currentPrice: number;
}

export interface ScoringWeights {
  volume: number;
  volatility: number;
  momentum: number;
  trend: number;
  risk: number;
}

export interface AssetScoreResult {
  symbol: string;
  pairSymbol: string;
  volumeScore: number;
  volatilityScore: number;
  momentumScore: number;
  trendScore: number;
  riskPenalty: number;
  totalScore: number;
  weights: ScoringWeights;
}

export class AssetScorer {
  // Pesos padrão (conforme documento DELFOS)
  private static readonly DEFAULT_WEIGHTS: ScoringWeights = {
    volume: 0.25,      // 25% - Liquidez é crítica
    volatility: 0.20,  // 20% - Volatilidade controlada
    momentum: 0.25,    // 25% - Momentum de curto prazo
    trend: 0.20,       // 20% - Força da tendência
    risk: 0.10,        // 10% - Penalidade por risco excessivo
  };

  /**
   * Calcula scores para múltiplos ativos
   */
  static scoreAssets(
    assets: AssetMetrics[],
    weights: ScoringWeights = this.DEFAULT_WEIGHTS
  ): AssetScoreResult[] {
    // Normalizar cada componente usando z-score
    const volumeScores = this.normalizeZScore(assets.map(a => a.volumeUsd));
    const volatilityScores = this.normalizeZScore(
      assets.map(a => a.volatility7d || a.volatility30d || 0)
    );
    const momentumScores = this.normalizeZScore(
      assets.map(a => a.momentum24h || a.momentum7d || 0)
    );
    const trendScores = this.normalizeZScore(
      assets.map(a => a.trendStrength || 0)
    );
    
    // Calcular penalidade de risco
    const riskPenalties = this.calculateRiskPenalties(assets);
    
    // Calcular score total para cada ativo
    const results: AssetScoreResult[] = assets.map((asset, i) => {
      const volumeScore = volumeScores[i];
      const volatilityScore = volatilityScores[i];
      const momentumScore = momentumScores[i];
      const trendScore = trendScores[i];
      const riskPenalty = riskPenalties[i];
      
      // Score total ponderado
      const totalScore =
        weights.volume * volumeScore +
        weights.volatility * volatilityScore +
        weights.momentum * momentumScore +
        weights.trend * trendScore -
        weights.risk * riskPenalty;
      
      return {
        symbol: asset.symbol,
        pairSymbol: asset.pairSymbol,
        volumeScore,
        volatilityScore,
        momentumScore,
        trendScore,
        riskPenalty,
        totalScore,
        weights,
      };
    });
    
    // Ordenar por score (maior para menor)
    results.sort((a, b) => b.totalScore - a.totalScore);
    
    return results;
  }

  /**
   * Normaliza valores usando z-score e mapeia para [0, 1]
   */
  private static normalizeZScore(values: number[]): number[] {
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    
    if (stdDev === 0) {
      return values.map(() => 0.5); // Todos iguais = score médio
    }
    
    // Calcular z-scores
    const zScores = values.map(v => (v - mean) / stdDev);
    
    // Mapear para [0, 1] usando sigmoid
    return zScores.map(z => 1 / (1 + Math.exp(-z)));
  }

  /**
   * Calcula penalidade de risco para cada ativo
   * Penaliza: spread alto, volatilidade extrema, ATR muito baixo
   */
  private static calculateRiskPenalties(assets: AssetMetrics[]): number[] {
    return assets.map(asset => {
      let penalty = 0;
      
      // Penalidade por spread alto
      if (asset.spreadMid !== null && asset.spreadMid > 0.003) { // > 0.3%
        penalty += Math.min((asset.spreadMid - 0.003) * 100, 0.5); // Max 0.5
      }
      
      // Penalidade por volatilidade extrema
      const vol = asset.volatility7d || asset.volatility30d;
      if (vol !== null && vol > 0.15) { // > 15% volatilidade diária
        penalty += Math.min((vol - 0.15) * 2, 0.3); // Max 0.3
      }
      
      // Penalidade por ATR muito baixo (pouco movimento)
      if (asset.atrDaily !== null && asset.atrDaily < 0.005) { // < 0.5%
        penalty += 0.2;
      }
      
      return Math.min(penalty, 1.0); // Cap at 1.0
    });
  }

  /**
   * Filtra e retorna TOP N ativos
   */
  static selectTopAssets(
    scoredAssets: AssetScoreResult[],
    count: number
  ): AssetScoreResult[] {
    return scoredAssets.slice(0, count);
  }

  /**
   * Agrupa ativos em clusters (versão simplificada usando score range)
   */
  static assignClusters(
    scoredAssets: AssetScoreResult[],
    numClusters: number = 10
  ): Map<number, AssetScoreResult[]> {
    const clusters = new Map<number, AssetScoreResult[]>();
    
    // Inicializar clusters
    for (let i = 0; i < numClusters; i++) {
      clusters.set(i, []);
    }
    
    // Distribuir ativos por clusters baseado em score
    scoredAssets.forEach((asset, index) => {
      const clusterId = Math.floor((index / scoredAssets.length) * numClusters);
      const actualCluster = Math.min(clusterId, numClusters - 1);
      clusters.get(actualCluster)!.push(asset);
    });
    
    return clusters;
  }
}
