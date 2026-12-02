import { CitizenBookingCampaign } from "@/features/citizen/booking-campaign";
import { CitizenCampaigns } from "@/features/citizen/campaigns";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import {
  CitizenAppointments,
  CitizenBooking,
  CitizenHome,
  CitizenProfile,
} from "@/features/citizen/citizen";
import {
  ManagerCampaigns,
  ManagerDashboard,
  ManagerIndicators,
  ManagerSlots,
  ManagerUnits,
} from "@/features/manager/manager";
import {
  ProfessionalAgenda,
  ProfessionalDashboard,
} from "@/features/professional/professional";
import { CitizenRegistration, Entry } from "@/features/session/entry";
import { Layout } from "@/shared/components/layout";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Entry />} />
      <Route path="cadastro-cidadao" element={<CitizenRegistration />} />
      <Route path="cidadao" element={<Layout role="citizen" />}>
        <Route index element={<CitizenHome />} />
        <Route path="campanhas" element={<CitizenCampaigns />} />
        <Route path="agendar" element={<CitizenBookingCampaign />} />
        <Route path="agendar/:campaignId" element={<CitizenBooking />} />
        <Route path="agendamentos" element={<CitizenAppointments />} />
        <Route path="cadastro" element={<CitizenProfile />} />
      </Route>
      <Route path="profissional" element={<Layout role="professional" />}>
        <Route index element={<ProfessionalDashboard />} />
        <Route path="agenda" element={<ProfessionalAgenda />} />
      </Route>
      <Route path="gestor" element={<Layout role="manager" />}>
        <Route index element={<ManagerDashboard />} />
        <Route path="indicadores" element={<ManagerIndicators />} />
        <Route path="campanhas" element={<ManagerCampaigns />} />
        <Route path="unidades" element={<ManagerUnits />} />
        <Route path="vagas" element={<ManagerSlots />} />
      </Route>
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  );
}
