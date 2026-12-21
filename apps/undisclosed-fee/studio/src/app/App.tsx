import { ToastProvider } from '@ld/ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Layout } from '@/app/Layout'
import { DuplicatesPage } from '@/pages/DuplicatesPage'
import { ExportPage } from '@/pages/ExportPage'
import { HistoryPage } from '@/pages/HistoryPage'
import { HomePage } from '@/pages/HomePage'
import { ListsPage } from '@/pages/ListsPage'
import { MatchdaysPage } from '@/pages/MatchdaysPage'
import { NewListPage } from '@/pages/NewListPage'
import { NewPersonPage } from '@/pages/NewPersonPage'
import { NewQuestionPage } from '@/pages/NewQuestionPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PeoplePage } from '@/pages/PeoplePage'
import { QuestionsPage } from '@/pages/QuestionsPage'

// Studio runs on this computer against one database, so data is fresh the moment it is fetched and a failed request
// is a refusal worth showing, not a network blip worth retrying.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: false, refetchOnWindowFocus: false },
    mutations: { retry: false },
  },
})

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/questions', element: <QuestionsPage /> },
      { path: '/questions/new', element: <NewQuestionPage /> },
      { path: '/questions/:id', element: <QuestionsPage /> },
      { path: '/duplicates', element: <DuplicatesPage /> },
      { path: '/people', element: <PeoplePage /> },
      { path: '/people/new', element: <NewPersonPage /> },
      { path: '/people/:id', element: <PeoplePage /> },
      { path: '/lists', element: <ListsPage /> },
      { path: '/lists/new', element: <NewListPage /> },
      { path: '/lists/:id', element: <ListsPage /> },
      { path: '/matchdays', element: <MatchdaysPage /> },
      { path: '/export', element: <ExportPage /> },
      { path: '/history', element: <HistoryPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider placement="top-center">
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  )
}
