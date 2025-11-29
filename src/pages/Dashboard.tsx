import { useEffect, useState } from 'react';
import { format, startOfWeek, endOfWeek, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';
import {
  Activity,
  TrendingUp,
  TrendingDown,
  Utensils,
  Dumbbell,
  Scale,
  PlusCircle,
  Flame,
} from 'lucide-react';

import type {
  Workout,
  Ernaehrung,
  Ziel,
  Koerperdaten,
  Uebung,
  WorkoutLog,
} from '@/types/gym';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

// Chart colors
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

// Workout type labels
const WORKOUT_TYPE_LABELS: Record<string, string> = {
  push: 'Push',
  pull: 'Pull',
  beine: 'Beine',
  ganzkoerper: 'Ganzkörper',
  oberkoerper: 'Oberkörper',
  unterkoerper: 'Unterkörper',
  cardio: 'Cardio',
  sonstiges: 'Sonstiges',
};

// Mood labels
const MOOD_LABELS: Record<string, string> = {
  schlecht: 'Schlecht',
  okay: 'Okay',
  gut: 'Gut',
  brutal: 'Brutal',
};

export default function Dashboard() {
  // State for data
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [ernaehrung, setErnaehrung] = useState<Ernaehrung[]>([]);
  const [ziele, setZiele] = useState<Ziel[]>([]);
  const [koerperdaten, setKoerperdaten] = useState<Koerperdaten[]>([]);
  const [uebungen, setUebungen] = useState<Uebung[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLog[]>([]);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Dialog state for quick workout creation
  const [showWorkoutDialog, setShowWorkoutDialog] = useState(false);
  const [workoutFormData, setWorkoutFormData] = useState({
    datum: format(new Date(), 'yyyy-MM-dd'),
    typ: 'push' as Workout['fields']['typ'],
    dauer_minuten: 60,
    stimmung: 'gut' as Workout['fields']['stimmung'],
    rest_day: false,
  });
  const [creatingWorkout, setCreatingWorkout] = useState(false);

  // Load all data
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      setError(null);

      const [
        workoutsData,
        ernaehrungData,
        zieleData,
        koerperdatenData,
        uebungenData,
        workoutLogsData,
      ] = await Promise.all([
        LivingAppsService.getWorkouts(),
        LivingAppsService.getErnaehrung(),
        LivingAppsService.getZiele(),
        LivingAppsService.getKoerperdaten(),
        LivingAppsService.getUebungen(),
        LivingAppsService.getWorkoutLogs(),
      ]);

      setWorkouts(workoutsData);
      setErnaehrung(ernaehrungData);
      setZiele(zieleData);
      setKoerperdaten(koerperdatenData);
      setUebungen(uebungenData);
      setWorkoutLogs(workoutLogsData);
    } catch (err) {
      console.error('Error loading data:', err);
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Daten');
    } finally {
      setLoading(false);
    }
  }

  // Create new workout
  async function handleCreateWorkout() {
    try {
      setCreatingWorkout(true);
      await LivingAppsService.createWorkout(workoutFormData);
      await loadData(); // Reload data
      setShowWorkoutDialog(false);
      // Reset form
      setWorkoutFormData({
        datum: format(new Date(), 'yyyy-MM-dd'),
        typ: 'push',
        dauer_minuten: 60,
        stimmung: 'gut',
        rest_day: false,
      });
    } catch (err) {
      console.error('Error creating workout:', err);
      alert('Fehler beim Erstellen des Workouts');
    } finally {
      setCreatingWorkout(false);
    }
  }

  // Calculate stats
  const activeZiel = ziele.find((z) => z.fields.status === 'aktiv');

  // This week's data
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(today, { weekStartsOn: 1 });

  const workoutsThisWeek = workouts.filter((w) => {
    const date = parseISO(w.fields.datum);
    return date >= weekStart && date <= weekEnd && !w.fields.rest_day;
  });

  const ernaehrungToday = ernaehrung.filter((e) => e.fields.datum === format(today, 'yyyy-MM-dd'));

  // Calculate today's nutrition totals
  const todayNutrition = ernaehrungToday.reduce(
    (acc, e) => ({
      kalorien: acc.kalorien + (e.fields.kalorien || 0),
      protein: acc.protein + (e.fields.protein || 0),
      carbs: acc.carbs + (e.fields.carbs || 0),
      fett: acc.fett + (e.fields.fett || 0),
    }),
    { kalorien: 0, protein: 0, carbs: 0, fett: 0 }
  );

  // Latest body data
  const latestKoerperdaten = koerperdaten.sort(
    (a, b) => new Date(b.fields.datum).getTime() - new Date(a.fields.datum).getTime()
  )[0];

  const previousKoerperdaten = koerperdaten.sort(
    (a, b) => new Date(b.fields.datum).getTime() - new Date(a.fields.datum).getTime()
  )[1];

  // Weight change
  const weightChange = latestKoerperdaten && previousKoerperdaten
    ? (latestKoerperdaten.fields.gewicht_kg || 0) - (previousKoerperdaten.fields.gewicht_kg || 0)
    : null;

  // Chart data: Last 30 days workouts
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (29 - i));
    return format(date, 'yyyy-MM-dd');
  });

  const workoutChartData = last30Days.map((date) => {
    const dayWorkouts = workouts.filter((w) => w.fields.datum === date && !w.fields.rest_day);
    return {
      date: format(parseISO(date), 'dd.MM', { locale: de }),
      count: dayWorkouts.length,
      dauer: dayWorkouts.reduce((sum, w) => sum + (w.fields.dauer_minuten || 0), 0),
    };
  });

  // Workout type distribution
  const workoutTypeData = Object.entries(
    workouts
      .filter((w) => !w.fields.rest_day)
      .reduce((acc, w) => {
        acc[w.fields.typ] = (acc[w.fields.typ] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
  ).map(([typ, count]) => ({
    name: WORKOUT_TYPE_LABELS[typ] || typ,
    value: count,
  }));

  // Top 5 exercises by volume (weight × reps)
  const exerciseVolumes: Record<string, number> = {};
  workoutLogs.forEach((log) => {
    const uebungId = extractRecordId(log.fields.uebung);
    if (!uebungId) return;
    const volume = (log.fields.gewicht || 0) * (log.fields.wiederholungen || 0);
    exerciseVolumes[uebungId] = (exerciseVolumes[uebungId] || 0) + volume;
  });

  const topExercises = Object.entries(exerciseVolumes)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([uebungId, volume]) => {
      const uebung = uebungen.find((u) => u.record_id === uebungId);
      return {
        name: uebung?.fields.name || 'Unbekannt',
        volume: Math.round(volume),
      };
    });

  // Weight progress chart (last 10 entries)
  const weightChartData = koerperdaten
    .sort((a, b) => new Date(a.fields.datum).getTime() - new Date(b.fields.datum).getTime())
    .slice(-10)
    .map((k) => ({
      date: format(parseISO(k.fields.datum), 'dd.MM', { locale: de }),
      gewicht: k.fields.gewicht_kg || 0,
      kfa: k.fields.kfa_geschaetzt || 0,
    }));

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]"></div>
          <p className="mt-4 text-muted-foreground">Lade Dashboard...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Fehler</CardTitle>
            <CardDescription>Beim Laden der Daten ist ein Fehler aufgetreten.</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <Button onClick={loadData}>Erneut versuchen</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
              Fitness & Ernährungs-Tracker
            </h1>
            <p className="text-muted-foreground mt-2">
              {format(today, 'EEEE, dd. MMMM yyyy', { locale: de })}
            </p>
          </div>
          <Button size="lg" onClick={() => setShowWorkoutDialog(true)}>
            <PlusCircle className="mr-2 h-5 w-5" />
            Workout erstellen
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Workouts this week */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Workouts diese Woche</CardTitle>
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{workoutsThisWeek.length}</div>
            <p className="text-xs text-muted-foreground">
              {activeZiel?.fields.trainingstage_pro_woche
                ? `Ziel: ${activeZiel.fields.trainingstage_pro_woche} / Woche`
                : 'Kein Ziel gesetzt'}
            </p>
            {activeZiel?.fields.trainingstage_pro_woche && (
              <div className="mt-2">
                {workoutsThisWeek.length >= activeZiel.fields.trainingstage_pro_woche ? (
                  <Badge className="bg-green-500">Ziel erreicht!</Badge>
                ) : (
                  <Badge variant="outline">
                    {activeZiel.fields.trainingstage_pro_woche - workoutsThisWeek.length} verbleibend
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Kalorien heute */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kalorien heute</CardTitle>
            <Flame className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayNutrition.kalorien} kcal</div>
            <p className="text-xs text-muted-foreground">
              {activeZiel?.fields.taeglich_kalorien
                ? `Ziel: ${activeZiel.fields.taeglich_kalorien} kcal`
                : 'Kein Ziel gesetzt'}
            </p>
            {activeZiel?.fields.taeglich_kalorien && (
              <div className="mt-2">
                {todayNutrition.kalorien >= activeZiel.fields.taeglich_kalorien ? (
                  <Badge className="bg-green-500">Ziel erreicht!</Badge>
                ) : (
                  <Badge variant="outline">
                    {activeZiel.fields.taeglich_kalorien - todayNutrition.kalorien} kcal verbleibend
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Protein heute */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Protein heute</CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{todayNutrition.protein}g</div>
            <p className="text-xs text-muted-foreground">
              {activeZiel?.fields.taeglich_protein
                ? `Ziel: ${activeZiel.fields.taeglich_protein}g`
                : 'Kein Ziel gesetzt'}
            </p>
            {activeZiel?.fields.taeglich_protein && (
              <div className="mt-2">
                {todayNutrition.protein >= activeZiel.fields.taeglich_protein ? (
                  <Badge className="bg-green-500">Ziel erreicht!</Badge>
                ) : (
                  <Badge variant="outline">
                    {activeZiel.fields.taeglich_protein - todayNutrition.protein}g verbleibend
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Aktuelles Gewicht */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aktuelles Gewicht</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {latestKoerperdaten?.fields.gewicht_kg
                ? `${latestKoerperdaten.fields.gewicht_kg} kg`
                : 'Keine Daten'}
            </div>
            {weightChange !== null && (
              <div className="flex items-center gap-1 mt-1">
                {weightChange > 0 ? (
                  <>
                    <TrendingUp className="h-4 w-4 text-red-500" />
                    <span className="text-xs text-red-500">+{weightChange.toFixed(1)} kg</span>
                  </>
                ) : weightChange < 0 ? (
                  <>
                    <TrendingDown className="h-4 w-4 text-green-500" />
                    <span className="text-xs text-green-500">{weightChange.toFixed(1)} kg</span>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">Keine Änderung</span>
                )}
              </div>
            )}
            {latestKoerperdaten && (
              <p className="text-xs text-muted-foreground mt-1">
                {format(parseISO(latestKoerperdaten.fields.datum), 'dd.MM.yyyy', { locale: de })}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Workout Activity Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Trainingsaktivität (30 Tage)</CardTitle>
            <CardDescription>Anzahl der Workouts pro Tag</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={workoutChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" name="Workouts" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Workout Type Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Trainingstypen</CardTitle>
            <CardDescription>Verteilung deiner Workouts</CardDescription>
          </CardHeader>
          <CardContent>
            {workoutTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={workoutTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {workoutTypeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Keine Workout-Daten vorhanden
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weight Progress & Top Exercises */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Weight Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Gewichtsverlauf</CardTitle>
            <CardDescription>Letzte 10 Messungen</CardDescription>
          </CardHeader>
          <CardContent>
            {weightChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weightChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="gewicht"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    name="Gewicht (kg)"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Keine Körperdaten vorhanden
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Exercises */}
        <Card>
          <CardHeader>
            <CardTitle>Top 5 Übungen</CardTitle>
            <CardDescription>Nach Gesamtvolumen (Gewicht × Wiederholungen)</CardDescription>
          </CardHeader>
          <CardContent>
            {topExercises.length > 0 ? (
              <div className="space-y-4">
                {topExercises.map((exercise, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-sm">
                        {index + 1}
                      </div>
                      <span className="font-medium">{exercise.name}</span>
                    </div>
                    <Badge variant="outline">{exercise.volume.toLocaleString('de-DE')} kg</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                Keine Workout-Logs vorhanden
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Workouts */}
        <Card>
          <CardHeader>
            <CardTitle>Letzte Workouts</CardTitle>
            <CardDescription>Deine letzten 5 Trainingseinheiten</CardDescription>
          </CardHeader>
          <CardContent>
            {workouts.length > 0 ? (
              <div className="space-y-3">
                {workouts
                  .sort((a, b) => new Date(b.fields.datum).getTime() - new Date(a.fields.datum).getTime())
                  .slice(0, 5)
                  .map((workout) => (
                    <div key={workout.record_id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={workout.fields.rest_day ? 'secondary' : 'default'}>
                            {workout.fields.rest_day ? 'Ruhetag' : WORKOUT_TYPE_LABELS[workout.fields.typ]}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {format(parseISO(workout.fields.datum), 'dd.MM.yyyy', { locale: de })}
                          </span>
                        </div>
                        {!workout.fields.rest_day && (
                          <div className="flex items-center gap-4 mt-2 text-sm">
                            <span className="flex items-center gap-1">
                              <Activity className="h-4 w-4" />
                              {workout.fields.dauer_minuten} min
                            </span>
                            <span>
                              Stimmung: {MOOD_LABELS[workout.fields.stimmung]}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Noch keine Workouts vorhanden
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Nutrition */}
        <Card>
          <CardHeader>
            <CardTitle>Letzte Mahlzeiten</CardTitle>
            <CardDescription>Deine letzten 5 Ernährungseinträge</CardDescription>
          </CardHeader>
          <CardContent>
            {ernaehrung.length > 0 ? (
              <div className="space-y-3">
                {ernaehrung
                  .sort((a, b) => new Date(b.fields.datum).getTime() - new Date(a.fields.datum).getTime())
                  .slice(0, 5)
                  .map((eintrag) => (
                    <div key={eintrag.record_id} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <Badge>{eintrag.fields.mahlzeit_typ}</Badge>
                        <span className="text-sm text-muted-foreground">
                          {format(parseISO(eintrag.fields.datum), 'dd.MM.yyyy', { locale: de })}
                        </span>
                      </div>
                      {eintrag.fields.beschreibung && (
                        <p className="text-sm mb-2">{eintrag.fields.beschreibung}</p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>{eintrag.fields.kalorien} kcal</span>
                        <span>P: {eintrag.fields.protein}g</span>
                        <span>K: {eintrag.fields.carbs}g</span>
                        <span>F: {eintrag.fields.fett}g</span>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Noch keine Ernährungseinträge vorhanden
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Workout Dialog */}
      <Dialog open={showWorkoutDialog} onOpenChange={setShowWorkoutDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Neues Workout erstellen</DialogTitle>
            <DialogDescription>
              Erstelle schnell ein neues Workout oder markiere einen Ruhetag
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="datum">Datum</Label>
              <Input
                id="datum"
                type="date"
                value={workoutFormData.datum}
                onChange={(e) => setWorkoutFormData({ ...workoutFormData, datum: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="typ">Trainingstyp</Label>
              <Select
                value={workoutFormData.typ}
                onValueChange={(value) =>
                  setWorkoutFormData({ ...workoutFormData, typ: value as Workout['fields']['typ'] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="push">Push</SelectItem>
                  <SelectItem value="pull">Pull</SelectItem>
                  <SelectItem value="beine">Beine</SelectItem>
                  <SelectItem value="ganzkoerper">Ganzkörper</SelectItem>
                  <SelectItem value="oberkoerper">Oberkörper</SelectItem>
                  <SelectItem value="unterkoerper">Unterkörper</SelectItem>
                  <SelectItem value="cardio">Cardio</SelectItem>
                  <SelectItem value="sonstiges">Sonstiges</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dauer">Dauer (Minuten)</Label>
              <Input
                id="dauer"
                type="number"
                min="1"
                value={workoutFormData.dauer_minuten}
                onChange={(e) =>
                  setWorkoutFormData({ ...workoutFormData, dauer_minuten: parseInt(e.target.value) || 0 })
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="stimmung">Stimmung</Label>
              <Select
                value={workoutFormData.stimmung}
                onValueChange={(value) =>
                  setWorkoutFormData({ ...workoutFormData, stimmung: value as Workout['fields']['stimmung'] })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="schlecht">Schlecht</SelectItem>
                  <SelectItem value="okay">Okay</SelectItem>
                  <SelectItem value="gut">Gut</SelectItem>
                  <SelectItem value="brutal">Brutal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="rest_day"
                checked={workoutFormData.rest_day}
                onChange={(e) => setWorkoutFormData({ ...workoutFormData, rest_day: e.target.checked })}
                className="h-4 w-4"
              />
              <Label htmlFor="rest_day" className="cursor-pointer">
                Ruhetag markieren
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowWorkoutDialog(false)}>
              Abbrechen
            </Button>
            <Button onClick={handleCreateWorkout} disabled={creatingWorkout}>
              {creatingWorkout ? 'Erstelle...' : 'Workout erstellen'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
