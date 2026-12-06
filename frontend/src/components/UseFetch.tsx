import { useState, useEffect } from 'react';

function useFetch<T = any>(url: string, options: RequestInit) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = async (overrideOptions = {}) => {
        try {
            setLoading(true);
            const response = await fetch(url, { ...options, ...overrideOptions });
            if (!response.ok) throw new Error(response.statusText);
            const json = await response.json();
            setData(json);
            setError(null);
        } catch (err) {
            setError(JSON.stringify(err));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (options.method === 'POST' || options.method === 'PUT') return;
        fetchData();
    }, [url]);

    return { data, loading, error, fetchData };
}
export default useFetch