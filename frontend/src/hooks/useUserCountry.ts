import { useEffect, useState } from "react";

const useUserCountry = () => {
    const [country, setCountry] = useState<string | null>(null);

    useEffect(() => {
        fetch("https://ipwho.is/")
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setCountry(data.country_code);
                }
            })
            .catch(err => {
                console.error("Failed to get country", err);
            });
    }, []);

    return country;
};

export default useUserCountry;
