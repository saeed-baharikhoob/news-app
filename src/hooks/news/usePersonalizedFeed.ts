import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setArticles, setLoading, setError } from '../../store/slices/newsSlice';
import { getLatestGuardianArticles } from '../../services/api/guardianAPI';
import { searchNYT } from '../../services/api/nytAPI';
import { searchNewsAPI } from '../../services/api/newsAPI';
import { Article } from "../../services/types";

export const usePersonalizedFeed = () => {
    const dispatch = useAppDispatch();
    const preferences = useAppSelector((state) => state.preferences);

    const getPersonalizedFeed = useCallback(async () => {
        try {
            dispatch(setLoading(true));

            const currentParams = {
                category: preferences.selectedCategories.length > 0
                    ? preferences.selectedCategories.join(',')
                    : undefined
            };

            const apiCalls = preferences.selectedSources.map(source => {
                switch (source) {
                    case 'The Guardian':
                        return getLatestGuardianArticles(currentParams);
                    case 'The New York Times':
                        return searchNYT(currentParams);
                    case 'NewsAPI':
                        return searchNewsAPI(currentParams);
                    default:
                        return null;
                }
            }).filter(Boolean);

            const results = await Promise.allSettled(apiCalls);
            let allArticles: Article[] = [];

            results.forEach(result => {
                if (result.status === 'fulfilled' && result.value) {
                    allArticles = [...allArticles, ...result.value.articles];
                }
            });

            allArticles = allArticles
                .filter((article, index, self) =>
                    index === self.findIndex(a => a.url === article.url)
                )
                .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

            dispatch(setArticles({
                articles: allArticles,
                totalResults: allArticles.length,
                currentPage: 1,
                totalPages: 1
            }));
        } catch (error) {
            console.error('Error fetching personalized feed:', error);
            dispatch(setError('Failed to fetch personalized feed'));
        }
    }, [dispatch, preferences.selectedSources, preferences.selectedCategories]);

    return {
        getPersonalizedFeed
    };
};