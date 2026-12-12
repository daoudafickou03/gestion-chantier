import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Icon from '@expo/vector-icons/Feather';
import { colors } from '../lib/theme';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import AccueilChantierPickerScreen from '../screens/dashboard/AccueilChantierPickerScreen';
import ChantierListScreen from '../screens/chantiers/ChantierListScreen';
import ChantierDetailScreen from '../screens/chantiers/ChantierDetailScreen';
import ChantierFormScreen from '../screens/chantiers/ChantierFormScreen';
import ChantierClientPickerScreen from '../screens/chantiers/ChantierClientPickerScreen';
import EtapeFormScreen from '../screens/chantiers/EtapeFormScreen';
import ChantierOuvrierPickerScreen from '../screens/chantiers/ChantierOuvrierPickerScreen';
import DepenseFormScreen from '../screens/depenses/DepenseFormScreen';
import PaiementFormScreen from '../screens/paiements/PaiementFormScreen';
import DocumentLibreEditorScreen from '../screens/documents/DocumentLibreEditorScreen';
import ClientListScreen from '../screens/clients/ClientListScreen';
import ClientDetailScreen from '../screens/clients/ClientDetailScreen';
import ClientFormScreen from '../screens/clients/ClientFormScreen';
import OuvrierListScreen from '../screens/ouvriers/OuvrierListScreen';
import OuvrierDetailScreen from '../screens/ouvriers/OuvrierDetailScreen';
import OuvrierFormScreen from '../screens/ouvriers/OuvrierFormScreen';
import PaieScreen from '../screens/paie/PaieScreen';
import type {
  ClientsStackParamList,
  ChantiersStackParamList,
  OuvriersStackParamList,
  AccueilStackParamList,
} from './types';
import { withSafeTop } from '../components/ui/withSafeTop';

// Conforme à phase2-navigation-ecrans.md : 4 onglets maximum, pas
// d'onglet Documents séparé (les documents s'ouvrent depuis un chantier).
const Tab = createBottomTabNavigator();

const AccueilStack = createNativeStackNavigator<AccueilStackParamList>();
function AccueilStackNavigator() {
  return (
    <AccueilStack.Navigator screenOptions={{ headerShown: false }}>
      <AccueilStack.Screen name="Dashboard" component={DashboardScreen} />
      <AccueilStack.Screen
        name="AccueilChantierPicker"
        component={AccueilChantierPickerScreen}
      />
    </AccueilStack.Navigator>
  );
}

// Chaque onglet a sa propre pile de navigation, pour pouvoir
// naviguer vers un détail/formulaire sans perdre la barre d'onglets.
const ChantiersStack = createNativeStackNavigator<ChantiersStackParamList>();
function ChantiersStackNavigator() {
  return (
    <ChantiersStack.Navigator screenOptions={{ headerShown: false }}>
      <ChantiersStack.Screen name="ChantierList" component={ChantierListScreen} />
      <ChantiersStack.Screen name="ChantierDetail" component={ChantierDetailScreen} />
      <ChantiersStack.Screen name="ChantierForm" component={ChantierFormScreen} />
      <ChantiersStack.Screen
        name="ChantierClientPicker"
        component={ChantierClientPickerScreen}
      />
      <ChantiersStack.Screen name="EtapeForm" component={EtapeFormScreen} />
      <ChantiersStack.Screen
        name="ChantierOuvrierPicker"
        component={ChantierOuvrierPickerScreen}
      />
      <ChantiersStack.Screen name="DepenseForm" component={DepenseFormScreen} />
      <ChantiersStack.Screen name="PaiementForm" component={PaiementFormScreen} />
      <ChantiersStack.Screen
        name="DocumentLibreEditor"
        component={DocumentLibreEditorScreen}
      />
    </ChantiersStack.Navigator>
  );
}

const ClientsStack = createNativeStackNavigator<ClientsStackParamList>();
function ClientsStackNavigator() {
  return (
    <ClientsStack.Navigator screenOptions={{ headerShown: false }}>
      <ClientsStack.Screen name="ClientList" component={ClientListScreen} />
      <ClientsStack.Screen name="ClientDetail" component={ClientDetailScreen} />
      <ClientsStack.Screen name="ClientForm" component={ClientFormScreen} />
    </ClientsStack.Navigator>
  );
}

const OuvriersStack = createNativeStackNavigator<OuvriersStackParamList>();
function OuvriersStackNavigator() {
  return (
    <OuvriersStack.Navigator screenOptions={{ headerShown: false }}>
      <OuvriersStack.Screen name="OuvrierList" component={OuvrierListScreen} />
      <OuvriersStack.Screen name="OuvrierDetail" component={OuvrierDetailScreen} />
      <OuvriersStack.Screen name="OuvrierForm" component={OuvrierFormScreen} />
      <OuvriersStack.Screen name="Paie" component={PaieScreen} />
    </OuvriersStack.Navigator>
  );
}

export default function AppTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarIcon: ({ color, size }) => {
          const iconByRoute: Record<string, string> = {
            Accueil: 'home',
            Chantiers: 'grid',
            Clients: 'users',
            Ouvriers: 'hard-hat',
          };
          return (
            <Icon name={iconByRoute[route.name] ?? 'circle'} size={size} color={color} />
          );
        },
      })}
    >
      <Tab.Screen name="Accueil" component={withSafeTop(AccueilStackNavigator)} />
      <Tab.Screen
        name="Chantiers"
        component={withSafeTop(ChantiersStackNavigator)}
        listeners={({ navigation }) => ({
          // Un appui sur l'onglet ramène toujours à la liste des chantiers :
          // évite qu'un formulaire laissé ouvert (via un raccourci Accueil
          // ou une fiche Client) reste affiché à la place de la liste.
          tabPress: () => {
            navigation.navigate('Chantiers', {
              screen: 'ChantierList',
              initial: false,
            });
          },
        })}
      />
      <Tab.Screen name="Clients" component={withSafeTop(ClientsStackNavigator)} />
      <Tab.Screen name="Ouvriers" component={withSafeTop(OuvriersStackNavigator)} />
    </Tab.Navigator>
  );
}