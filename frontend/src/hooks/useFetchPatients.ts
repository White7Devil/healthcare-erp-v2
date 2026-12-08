import { useState, useEffect, useCallback } from 'react';
import { patientService } from '../services/patientService';
import { ApiError, type UserRole, type Patient } from '../services/apiClient';

export const useFetchPatients = (currentRole: UserRole) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadPatients = useCallback(async (isMounted: boolean) => {
    try {
      // 🚀 Consuming your updated, role-aware patient service layer configuration mapping
      const data = await patientService.getAll(currentRole);
      if (isMounted) {
        setPatients(data);
      }
    } catch (err: unknown) {
      if (isMounted) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('An unexpected error occurred while fetching list.');
        }
      }
    } finally {
      if (isMounted) {
        setIsLoading(false);
      }
    }
  }, [currentRole]);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setError(null);
    
    Promise.resolve().then(() => {
      loadPatients(isMounted);
    });

    return () => {
      isMounted = false;
    };
  }, [loadPatients]);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    loadPatients(true);
  }, [loadPatients]);

  return { patients, isLoading, error, refetch };
};
