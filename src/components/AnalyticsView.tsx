import { useState, useEffect } from 'react';
import {
  TrendingUp,
  Target,
  Award,
  Calendar,
  BarChart3,
  Lightbulb,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Database } from '../lib/database.types';

type Entry = Database['public']['Tables']['entries']['Row'];

interface Analytics {
  totalEntries: number;
  averageRating: number;
  recentTrend: 'up' | 'down' | 'stable';
  topTags: { tag: string; count: number }[];
  categoryBreakdown: { professional: number; personal: number };
  monthlyCount: number;
  improvementAreas: string[];
  strengths: string[];
}

export function AnalyticsView() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadAnalytics();
    }
  }, [user]);

  const loadAnalytics = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('entries')
      .select('*')
      .order('mission_date', { ascending: false });

    if (!error && data) {
      setEntries(data);
      calculateAnalytics(data);
    }
    setLoading(false);
  };

  const calculateAnalytics = (data: Entry[]) => {
    if (data.length === 0) {
      setAnalytics(null);
      return;
    }

    const totalEntries = data.length;
    const ratingsWithValues = data.filter((e) => e.rating !== null);
    const averageRating = ratingsWithValues.length > 0
      ? ratingsWithValues.reduce((sum, e) => sum + (e.rating || 0), 0) / ratingsWithValues.length
      : 0;

    const tagCounts = new Map<string, number>();
    data.forEach((entry) => {
      entry.tags.forEach((tag) => {
        tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      });
    });

    const topTags = Array.from(tagCounts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const categoryBreakdown = {
      professional: data.filter((e) => e.category === 'professional').length,
      personal: data.filter((e) => e.category === 'personal').length,
    };

    const thisMonth = new Date();
    thisMonth.setDate(1);
    const monthlyCount = data.filter(
      (e) => new Date(e.mission_date) >= thisMonth
    ).length;

    const recent5 = data.slice(0, 5).filter((e) => e.rating !== null);
    const previous5 = data.slice(5, 10).filter((e) => e.rating !== null);

    let recentTrend: 'up' | 'down' | 'stable' = 'stable';
    if (recent5.length > 0 && previous5.length > 0) {
      const recentAvg = recent5.reduce((sum, e) => sum + (e.rating || 0), 0) / recent5.length;
      const previousAvg = previous5.reduce((sum, e) => sum + (e.rating || 0), 0) / previous5.length;
      if (recentAvg > previousAvg + 0.3) recentTrend = 'up';
      else if (recentAvg < previousAvg - 0.3) recentTrend = 'down';
    }

    const lowRatedEntries = data.filter((e) => e.rating && e.rating <= 2);
    const highRatedEntries = data.filter((e) => e.rating && e.rating >= 4);

    const improvementAreas = generateImprovementAreas(
      data,
      lowRatedEntries,
      averageRating,
      categoryBreakdown
    );
    const strengths = generateStrengths(highRatedEntries, topTags, recentTrend);

    setAnalytics({
      totalEntries,
      averageRating,
      recentTrend,
      topTags,
      categoryBreakdown,
      monthlyCount,
      improvementAreas,
      strengths,
    });
  };

  const generateImprovementAreas = (
    allEntries: Entry[],
    lowRated: Entry[],
    avgRating: number,
    breakdown: { professional: number; personal: number }
  ): string[] => {
    const suggestions: string[] = [];

    if (avgRating < 3) {
      suggestions.push(
        "Votre note moyenne est faible. Prenez le temps d'identifier les obstacles récurrents dans vos missions."
      );
    }

    if (lowRated.length > 0) {
      const commonTags = new Map<string, number>();
      lowRated.forEach((e) =>
        e.tags.forEach((tag) => commonTags.set(tag, (commonTags.get(tag) || 0) + 1))
      );
      const mostCommon = Array.from(commonTags.entries()).sort((a, b) => b[1] - a[1])[0];
      if (mostCommon) {
        suggestions.push(
          `Le tag "${mostCommon[0]}" apparaît souvent dans vos missions mal notées. Focalisez-vous sur cette compétence.`
        );
      }
    }

    if (breakdown.personal < breakdown.professional * 0.2) {
      suggestions.push(
        "Vous documentez peu vos expériences personnelles. L'équilibre vie pro/perso est important pour votre développement."
      );
    }

    if (allEntries.length < 5) {
      suggestions.push(
        "Documentez plus régulièrement vos missions pour obtenir des analyses plus pertinentes et suivre votre progression."
      );
    }

    const recentEntries = allEntries.slice(0, 10);
    const withoutLessons = recentEntries.filter((e) => !e.lessons_learned || e.lessons_learned.trim().length < 20);
    if (withoutLessons.length > recentEntries.length / 2) {
      suggestions.push(
        "Vous oubliez souvent de noter vos leçons apprises. C'est la partie la plus importante pour votre amélioration !"
      );
    }

    if (suggestions.length === 0) {
      suggestions.push(
        "Continuez à documenter régulièrement vos missions pour maintenir votre progression."
      );
    }

    return suggestions;
  };

  const generateStrengths = (
    highRated: Entry[],
    topTags: { tag: string; count: number }[],
    trend: 'up' | 'down' | 'stable'
  ): string[] => {
    const strengths: string[] = [];

    if (trend === 'up') {
      strengths.push(
        "Excellente progression ! Vos missions récentes sont mieux évaluées que les précédentes."
      );
    }

    if (highRated.length > 0) {
      const tagCounts = new Map<string, number>();
      highRated.forEach((e) =>
        e.tags.forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1))
      );
      const topStrength = Array.from(tagCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      if (topStrength) {
        strengths.push(
          `Vous excellez dans le domaine "${topStrength[0]}". Continuez à capitaliser sur cette force !`
        );
      }
    }

    if (topTags.length > 0 && topTags[0].count > 3) {
      strengths.push(
        `Vous avez une expertise développée en "${topTags[0].tag}" avec ${topTags[0].count} missions documentées.`
      );
    }

    if (strengths.length === 0) {
      strengths.push(
        "Continuez à documenter vos succès pour identifier vos forces principales."
      );
    }

    return strengths;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="bg-white rounded-2xl shadow-md p-12 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <BarChart3 className="w-8 h-8 text-blue-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          Pas encore de données
        </h3>
        <p className="text-gray-600">
          Commencez à documenter vos missions pour voir vos analyses et statistiques
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Analyses et Insights</h2>
        <p className="text-gray-600">
          Découvrez vos statistiques et recevez des conseils personnalisés
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-500">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-8 h-8 text-blue-600" />
            <span className="text-3xl font-bold text-gray-900">
              {analytics.totalEntries}
            </span>
          </div>
          <p className="text-gray-600 font-medium">Missions totales</p>
          <p className="text-sm text-gray-500 mt-1">
            {analytics.monthlyCount} ce mois
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-yellow-500">
          <div className="flex items-center justify-between mb-2">
            <Award className="w-8 h-8 text-yellow-600" />
            <span className="text-3xl font-bold text-gray-900">
              {analytics.averageRating.toFixed(1)}
            </span>
          </div>
          <p className="text-gray-600 font-medium">Note moyenne</p>
          <div className="flex items-center mt-1">
            {analytics.recentTrend === 'up' && (
              <span className="flex items-center text-sm text-green-600">
                <ArrowUp className="w-4 h-4 mr-1" />
                En progression
              </span>
            )}
            {analytics.recentTrend === 'down' && (
              <span className="flex items-center text-sm text-red-600">
                <ArrowDown className="w-4 h-4 mr-1" />
                En baisse
              </span>
            )}
            {analytics.recentTrend === 'stable' && (
              <span className="text-sm text-gray-500">Stable</span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-500">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 text-green-600" />
            <span className="text-3xl font-bold text-gray-900">
              {analytics.categoryBreakdown.professional}
            </span>
          </div>
          <p className="text-gray-600 font-medium">Missions pro</p>
          <p className="text-sm text-gray-500 mt-1">
            {analytics.categoryBreakdown.personal} personnelles
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-500">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 text-purple-600" />
            <span className="text-3xl font-bold text-gray-900">
              {analytics.topTags.length}
            </span>
          </div>
          <p className="text-gray-600 font-medium">Compétences</p>
          <p className="text-sm text-gray-500 mt-1">Domaines documentés</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <Award className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Vos forces</h3>
          </div>
          <ul className="space-y-3">
            {analytics.strengths.map((strength, index) => (
              <li key={index} className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 text-sm font-bold">✓</span>
                </div>
                <p className="text-gray-700 leading-relaxed">{strength}</p>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Lightbulb className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">
              Axes d'amélioration
            </h3>
          </div>
          <ul className="space-y-3">
            {analytics.improvementAreas.map((area, index) => (
              <li key={index} className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-blue-600 text-sm font-bold">→</span>
                </div>
                <p className="text-gray-700 leading-relaxed">{area}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {analytics.topTags.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">
            Compétences les plus documentées
          </h3>
          <div className="space-y-3">
            {analytics.topTags.map((tag, index) => {
              const percentage = (tag.count / analytics.totalEntries) * 100;
              return (
                <div key={index}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-medium text-gray-700">{tag.tag}</span>
                    <span className="text-sm text-gray-600">
                      {tag.count} missions ({percentage.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div
                      className="bg-blue-600 h-2.5 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
