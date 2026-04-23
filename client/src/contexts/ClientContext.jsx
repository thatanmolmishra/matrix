import { createContext, useContext, useState, useEffect } from 'react';
import { clients as clientsApi } from '../services/api';

const ClientContext = createContext(null);

export function ClientProvider({ children }) {
  const [clients, setClients] = useState([]);
  const [activeClient, setActiveClient] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    try {
      const res = await clientsApi.getAll();
      setClients(res.data);
      
      // Select the first client by default if none is selected
      const savedClient = localStorage.getItem('matrix_active_client');
      if (savedClient && res.data.find(c => c.id === savedClient)) {
        setActiveClient(res.data.find(c => c.id === savedClient));
      } else if (res.data.length > 0) {
        setActiveClient(res.data[0]);
      } else {
        setActiveClient(null);
      }
    } catch (err) {
      console.error('Failed to load clients', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const selectClient = (clientId) => {
    if (!clientId) {
      setActiveClient(null);
      localStorage.removeItem('matrix_active_client');
      return;
    }
    const client = clients.find(c => c.id === clientId);
    if (client) {
      setActiveClient(client);
      localStorage.setItem('matrix_active_client', client.id);
    }
  };

  return (
    <ClientContext.Provider value={{ 
      clientList: clients, 
      selectedClientId: activeClient?.id, 
      setSelectedClientId: selectClient, 
      selectedClient: activeClient,
      loading, 
      refreshClients: fetchClients 
    }}>
      {children}
    </ClientContext.Provider>
  );
}

export const useClient = () => useContext(ClientContext);
