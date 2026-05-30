import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import AssessmentSetupPage from './pages/AssessmentSetupPage'
import DomainOverviewPage from './pages/DomainOverviewPage'
import QuestionnairePage from './pages/QuestionnairePage'
import ResultsPage from './pages/ResultsPage'
import RecommendationsPage from './pages/RecommendationsPage'
import ReportPage from './pages/ReportPage'
import HistoryPage from './pages/HistoryPage'
import GlossaryPage from './pages/GlossaryPage'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/"                                    element={<HomePage />} />
          <Route path="/setup"                               element={<AssessmentSetupPage />} />
          <Route path="/sessions/:sessionId/domains"         element={<DomainOverviewPage />} />
          <Route path="/sessions/:sessionId/questionnaire"   element={<QuestionnairePage />} />
          <Route path="/sessions/:sessionId/results"         element={<ResultsPage />} />
          <Route path="/sessions/:sessionId/recommendations" element={<RecommendationsPage />} />
          <Route path="/sessions/:sessionId/report"          element={<ReportPage />} />
          <Route path="/history"                             element={<HistoryPage />} />
          <Route path="/glossary"                            element={<GlossaryPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
